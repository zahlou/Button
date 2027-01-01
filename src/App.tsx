/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './lib/firebase';
import {
  clampStr,
  FIELD_LIMITS,
  makeSafeId,
  type AppView,
  type CoupleSettings,
  type DirectQuestion,
  type HappinessCategory,
  type HappinessItem,
  type JournalEntry,
  type JournalEntryType,
  type MemberProfile,
  type MutualSummaryData,
  type PartnerResponseData,
  type PatternFeedback,
  type PatternRecord,
  type Persona,
  type PrivateReport,
  type RedReportPayload,
  type SharedNote,
  type SharedReport,
  type SharedReportStatus,
  type ThreadMessage,
  type YellowReportPayload,
} from './lib/types';
import { OTHER_PERSONA } from './data/constants';
import { PRELOADED_PATTERNS } from './data/preloadedPatterns';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { AppShell } from './components/AppShell';
import { HomePage } from './components/HomePage';
import { RedButtonFlow } from './components/RedButtonFlow';
import { YellowButtonFlow } from './components/YellowButtonFlow';
import { InboxView, SentReportsView } from './components/InboxAndSent';
import { ThreadView } from './components/ThreadView';
import { JournalView } from './components/JournalView';
import { PatternsView } from './components/PatternsView';
import { HappinessView } from './components/HappinessView';
import { SettingsView, SharedSpaceView } from './components/SharedSpaceAndSettings';

function MainApp() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [member, setMember] = useState<MemberProfile | null>(null);
  const [coupleSettings, setCoupleSettings] = useState<CoupleSettings | null>(null);
  const [gateMode, setGateMode] = useState<'loading' | 'signed_out' | 'onboarding' | 'not_invited' | 'ready'>('loading');
  const [suggestedPersona, setSuggestedPersona] = useState<Persona | null>(null);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeView, setActiveView] = useState<AppView>('home');
  const [activeDraft, setActiveDraft] = useState<PrivateReport | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);

  // Scoped real-time Firestore collections
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [privateReports, setPrivateReports] = useState<PrivateReport[]>([]);
  const [sentReports, setSentReports] = useState<SharedReport[]>([]);
  const [incomingReports, setIncomingReports] = useState<SharedReport[]>([]);
  const [threadMessages, setThreadMessages] = useState<ThreadMessage[]>([]);
  const [patterns, setPatterns] = useState<PatternRecord[]>([]);
  const [happinessItems, setHappinessItems] = useState<HappinessItem[]>([]);
  const [sharedNotes, setSharedNotes] = useState<SharedNote[]>([]);
  const [partnerDirectory, setPartnerDirectory] = useState<Record<string, string>>({});

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthError('');

      if (!user) {
        setMember(null);
        setCoupleSettings(null);
        setGateMode('signed_out');
        setAuthReady(true);
        return;
      }

      const email = (user.email || '').toLowerCase();
      const isAdmin = email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      try {
        // 1. Check couple_settings/main (may not exist yet for first-time setup)
        let settingsData: CoupleSettings | null = null;
        try {
          const settingsSnap = await getDoc(doc(db, 'couple_settings', 'main'));
          if (settingsSnap.exists()) {
            settingsData = settingsSnap.data() as CoupleSettings;
            setCoupleSettings(settingsData);
          }
        } catch {
          // Outsider or uninitialized — handled below.
        }

        // 2. Check existing member profile
        const memberSnap = await getDoc(doc(db, 'members', user.uid));
        if (memberSnap.exists()) {
          setMember(memberSnap.data() as MemberProfile);
          setGateMode('ready');
          setAuthReady(true);
          return;
        }

        // 3. Determine invitation eligibility
        if (isAdmin) {
          setSuggestedPersona('zahra');
          setGateMode('onboarding');
        } else if (
          settingsData &&
          ((settingsData.zahraEmail && settingsData.zahraEmail.toLowerCase() === email) ||
            (settingsData.rezaEmail && settingsData.rezaEmail.toLowerCase() === email))
        ) {
          setSuggestedPersona(
            settingsData.zahraEmail.toLowerCase() === email ? 'zahra' : 'reza'
          );
          setGateMode('onboarding');
        } else {
          setGateMode('not_invited');
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        setAuthError('خطا در بررسی وضعیت حساب کاربری. لطفاً دوباره امتحان کنید.');
        setGateMode('signed_out');
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Real-time listeners (strictly gated on authReady && member)
  useEffect(() => {
    if (!authReady || !fbUser || !member || gateMode !== 'ready') return;
    const uid = fbUser.uid;
    const persona = member.persona;

    // 1. Couple settings
    const unsubSettings = onSnapshot(
      doc(db, 'couple_settings', 'main'),
      (snap) => {
        if (snap.exists()) setCoupleSettings(snap.data() as CoupleSettings);
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'couple_settings/main')
    );

    // 2. Partner directory (non-PII UID lookup)
    const unsubDir = onSnapshot(
      query(collection(db, 'partner_directory'), limit(4)),
      (snap) => {
        const map: Record<string, string> = {};
        snap.docs.forEach((d) => {
          const data = d.data() as { persona: string; uid: string };
          map[data.persona] = data.uid;
        });
        setPartnerDirectory(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'partner_directory')
    );

    // 3. Strictly private journal
    const unsubJournal = onSnapshot(
      query(
        collection(db, 'users', uid, 'journal'),
        where('ownerId', '==', uid),
        limit(100)
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<JournalEntry, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setJournalEntries(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/journal`)
    );

    // 4. Strictly private drafts & reports
    const unsubPrivate = onSnapshot(
      query(
        collection(db, 'users', uid, 'private_reports'),
        where('ownerId', '==', uid),
        limit(100)
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PrivateReport, 'id'>),
        }));
        list.sort((a, b) => (b.updatedAt?.seconds ?? 0) - (a.updatedAt?.seconds ?? 0));
        setPrivateReports(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/private_reports`)
    );

    // 5. Shared reports — Sent (provably rule-compliant query)
    const unsubSent = onSnapshot(
      query(
        collection(db, 'shared_reports'),
        where('senderUid', '==', uid),
        limit(50)
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SharedReport, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setSentReports(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'shared_reports')
    );

    // 6. Shared reports — Incoming (provably rule-compliant query)
    const unsubIncoming = onSnapshot(
      query(
        collection(db, 'shared_reports'),
        where('recipientPersona', '==', persona),
        limit(50)
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SharedReport, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setIncomingReports(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'shared_reports')
    );

    // 7. Patterns
    const unsubPatterns = onSnapshot(
      query(collection(db, 'patterns'), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PatternRecord, 'id'>),
        }));
        setPatterns(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'patterns')
    );

    // 8. Happiness items
    const unsubHappy = onSnapshot(
      query(collection(db, 'happiness_items'), limit(150)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<HappinessItem, 'id'>),
        }));
        setHappinessItems(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'happiness_items')
    );

    // 9. Shared notes & agreements
    const unsubNotes = onSnapshot(
      query(collection(db, 'shared_notes'), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SharedNote, 'id'>),
        }));
        list.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        setSharedNotes(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'shared_notes')
    );

    return () => {
      unsubSettings();
      unsubDir();
      unsubJournal();
      unsubPrivate();
      unsubSent();
      unsubIncoming();
      unsubPatterns();
      unsubHappy();
      unsubNotes();
    };
  }, [authReady, fbUser, member, gateMode]);

  // Real-time messages listener for open thread only
  useEffect(() => {
    if (!authReady || !fbUser || !member || gateMode !== 'ready' || !activeThreadId) {
      setThreadMessages([]);
      return;
    }
    const path = `shared_reports/${activeThreadId}/messages`;
    const unsub = onSnapshot(
      query(collection(db, path), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ThreadMessage, 'id'>),
        }));
        list.sort((a, b) => (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0));
        setThreadMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, fbUser, member, gateMode, activeThreadId]);

  const allSharedReports = useMemo(() => {
    const map = new Map<string, SharedReport>();
    [...sentReports, ...incomingReports].forEach((r) => map.set(r.id, r));
    return Array.from(map.values()).sort(
      (a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)
    );
  }, [sentReports, incomingReports]);

  const unreadInboxCount = useMemo(
    () => incomingReports.filter((r) => !r.openedByRecipient).length,
    [incomingReports]
  );

  const recentDrafts = useMemo(
    () => privateReports.filter((r) => r.status === 'draft'),
    [privateReports]
  );

  const activeThreadReport = useMemo(
    () => allSharedReports.find((r) => r.id === activeThreadId) ?? null,
    [allSharedReports, activeThreadId]
  );

  // ─── Auth Actions ────────────────────────────────────────────────────
  const handleSignIn = async () => {
    try {
      setAuthBusy(true);
      setAuthError('');
      await signInWithPopup(auth, googleProvider);
    } catch {
      setAuthError('ورود با گوگل انجام نشد. لطفاً دوباره امتحان کنید.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveView('home');
    setActiveThreadId(null);
    setActiveDraft(null);
  };

  const handleClaimAccount = async ({
    persona,
    displayName,
    partnerEmail,
  }: {
    persona: Persona;
    displayName: string;
    partnerEmail: string;
  }) => {
    if (!fbUser || !fbUser.email) return;
    const email = fbUser.email.toLowerCase();
    const isAdmin = email === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    try {
      setAuthBusy(true);
      setAuthError('');

      if (isAdmin) {
        const settingsRef = doc(db, 'couple_settings', 'main');
        const settingsSnap = await getDoc(settingsRef);
        if (!settingsSnap.exists()) {
          const settingsDoc: Omit<CoupleSettings, 'updatedAt'> & { updatedAt: ReturnType<typeof serverTimestamp> } = {
            adminUid: fbUser.uid,
            adminEmail: email,
            zahraEmail: persona === 'zahra' ? email : partnerEmail,
            rezaEmail: persona === 'reza' ? email : partnerEmail,
            aiPatternConsentZahra: false,
            aiPatternConsentReza: false,
            updatedAt: serverTimestamp(),
          };
          await setDoc(settingsRef, settingsDoc);
        }
      }

      const memberDoc = {
        uid: fbUser.uid,
        persona,
        displayName: clampStr(displayName, FIELD_LIMITS.displayName),
        email: clampStr(email, FIELD_LIMITS.email),
        aiJournalConsent: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'members', fbUser.uid), memberDoc);

      await setDoc(doc(db, 'partner_directory', persona), {
        uid: fbUser.uid,
        persona,
        displayName: clampStr(displayName, FIELD_LIMITS.displayName),
        updatedAt: serverTimestamp(),
      });

      setMember({
        uid: fbUser.uid,
        persona,
        displayName: clampStr(displayName, FIELD_LIMITS.displayName),
        email: clampStr(email, FIELD_LIMITS.email),
        aiJournalConsent: false,
      });
      setGateMode('ready');
    } catch (err) {
      console.error('Claim account failed:', err);
      setAuthError('ثبت حساب انجام نشد. از تأیید ایمیل گوگل خود مطمئن شوید.');
    } finally {
      setAuthBusy(false);
    }
  };

  // ─── Private Reports (Red & Yellow) ──────────────────────────────────
  const handleSavePrivateReport = useCallback(
    async (
      reportType: 'red' | 'yellow',
      draftId: string | null,
      title: string,
      step: number,
      status: 'draft' | 'saved_private' | 'shared',
      payload: RedReportPayload | YellowReportPayload,
      linkedSharedId = ''
    ): Promise<string> => {
      if (!fbUser) throw new Error('Not signed in');
      const id = draftId || makeSafeId(reportType);
      const ref = doc(db, 'users', fbUser.uid, 'private_reports', id);
      try {
        if (draftId) {
          await updateDoc(ref, {
            title: clampStr(title, FIELD_LIMITS.title),
            currentStep: Math.min(9, Math.max(1, step)),
            status,
            linkedSharedReportId: clampStr(linkedSharedId, 128),
            payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: fbUser.uid,
            reportType,
            title: clampStr(title, FIELD_LIMITS.title),
            currentStep: Math.min(9, Math.max(1, step)),
            status,
            linkedSharedReportId: clampStr(linkedSharedId, 128),
            payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, draftId ? OperationType.UPDATE : OperationType.CREATE, `users/${fbUser.uid}/private_reports/${id}`);
      }
    },
    [fbUser]
  );

  const handleDeletePrivateDraft = async (draftId: string) => {
    if (!fbUser) return;
    try {
      await deleteDoc(doc(db, 'users', fbUser.uid, 'private_reports', draftId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${fbUser.uid}/private_reports/${draftId}`);
    }
  };

  // ─── Sharing Reports & Thread Operations ─────────────────────────────
  const handleShareReport = async (
    reportType: 'red' | 'yellow',
    params: {
      draftId: string;
      title: string;
      sharedSections: string[];
      incidentData: Record<string, unknown>;
      directQuestions: DirectQuestion[];
    }
  ): Promise<string> => {
    if (!fbUser || !member) throw new Error('Not ready');
    const recipientPersona = OTHER_PERSONA(member.persona);
    const id = makeSafeId('rep');
    const path = `shared_reports/${id}`;
    try {
      await setDoc(doc(db, 'shared_reports', id), {
        senderUid: fbUser.uid,
        senderPersona: member.persona,
        recipientPersona,
        recipientUid: partnerDirectory[recipientPersona] || '',
        reportType,
        status: 'sent',
        title: clampStr(params.title, FIELD_LIMITS.title),
        sharedSections: params.sharedSections.slice(0, 16),
        incidentData: params.incidentData,
        directQuestions: params.directQuestions.slice(0, 3),
        openedByRecipient: false,
        responseDraftStatus: 'none',
        partnerResponse: {},
        mutualSummary: {},
        hasMutualSummary: false,
        agreementStatus: 'none',
        agreementZahraAccepted: false,
        agreementRezaAccepted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveThreadId(id);
      setActiveDraft(null);
      setActiveView('thread');
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleOpenSharedReport = async (report: SharedReport) => {
    setActiveThreadId(report.id);
    setActiveView('thread');
    if (
      fbUser &&
      member &&
      (report.recipientPersona === member.persona || report.recipientUid === fbUser.uid) &&
      !report.openedByRecipient
    ) {
      try {
        await updateDoc(doc(db, 'shared_reports', report.id), {
          recipientUid: fbUser.uid,
          openedByRecipient: true,
          status: report.status === 'sent' ? 'awaiting_response' : report.status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `shared_reports/${report.id}`);
      }
    }
  };

  const handleUpdateThreadStatus = async (reportId: string, status: SharedReportStatus) => {
    try {
      await updateDoc(doc(db, 'shared_reports', reportId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shared_reports/${reportId}`);
    }
  };

  const handleSaveDraftResponse = async (
    reportId: string,
    partnerResponse: PartnerResponseData,
    directQuestions: DirectQuestion[]
  ) => {
    if (!fbUser) return;
    try {
      await updateDoc(doc(db, 'shared_reports', reportId), {
        recipientUid: fbUser.uid,
        openedByRecipient: true,
        responseDraftStatus: 'in_progress',
        status: 'responding',
        partnerResponse,
        directQuestions: directQuestions.slice(0, 3),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shared_reports/${reportId}`);
    }
  };

  const handleSubmitResponse = async (
    reportId: string,
    partnerResponse: PartnerResponseData,
    directQuestions: DirectQuestion[]
  ) => {
    if (!fbUser) return;
    try {
      await updateDoc(doc(db, 'shared_reports', reportId), {
        recipientUid: fbUser.uid,
        openedByRecipient: true,
        responseDraftStatus: 'submitted',
        status: 'answered',
        partnerResponse,
        directQuestions: directQuestions.slice(0, 3),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shared_reports/${reportId}`);
    }
  };

  const handleAddThreadMessage = async (
    reportId: string,
    body: string,
    kind: ThreadMessage['kind']
  ) => {
    if (!fbUser || !member) return;
    const msgId = makeSafeId('msg');
    const path = `shared_reports/${reportId}/messages/${msgId}`;
    try {
      await setDoc(doc(db, 'shared_reports', reportId, 'messages', msgId), {
        reportId,
        senderUid: fbUser.uid,
        senderPersona: member.persona,
        body: clampStr(body, FIELD_LIMITS.messageBody),
        kind,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const handleSaveMutualSummary = async (reportId: string, summary: MutualSummaryData) => {
    try {
      await updateDoc(doc(db, 'shared_reports', reportId), {
        mutualSummary: summary,
        hasMutualSummary: true,
        agreementStatus: 'proposed',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shared_reports/${reportId}`);
    }
  };

  const handleAcceptAgreement = async (reportId: string, persona: Persona) => {
    const target = allSharedReports.find((r) => r.id === reportId);
    if (!target) return;
    const nextZahra = persona === 'zahra' ? true : target.agreementZahraAccepted;
    const nextReza = persona === 'reza' ? true : target.agreementRezaAccepted;
    try {
      await updateDoc(doc(db, 'shared_reports', reportId), {
        agreementZahraAccepted: nextZahra,
        agreementRezaAccepted: nextReza,
        agreementStatus: nextZahra && nextReza ? 'accepted_both' : 'proposed',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shared_reports/${reportId}`);
    }
  };

  const handleDeleteSharedReport = async (reportId: string) => {
    try {
      await deleteDoc(doc(db, 'shared_reports', reportId));
      setActiveThreadId(null);
      setActiveView('sent');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `shared_reports/${reportId}`);
    }
  };

  // ─── Private Journal Operations ──────────────────────────────────────
  const handleSaveJournal = async (params: {
    id: string | null;
    title: string;
    content: string;
    entryType: JournalEntryType;
    moodTag: string;
    aiAuthorized: boolean;
  }) => {
    if (!fbUser) return;
    const id = params.id || makeSafeId('jrn');
    const ref = doc(db, 'users', fbUser.uid, 'journal', id);
    try {
      if (params.id) {
        await updateDoc(ref, {
          title: clampStr(params.title, FIELD_LIMITS.title),
          content: clampStr(params.content, FIELD_LIMITS.journalContent),
          entryType: params.entryType,
          moodTag: clampStr(params.moodTag, FIELD_LIMITS.moodTag),
          aiAuthorized: params.aiAuthorized,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: fbUser.uid,
          title: clampStr(params.title, FIELD_LIMITS.title),
          content: clampStr(params.content, FIELD_LIMITS.journalContent),
          entryType: params.entryType,
          moodTag: clampStr(params.moodTag, FIELD_LIMITS.moodTag),
          aiAuthorized: params.aiAuthorized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, params.id ? OperationType.UPDATE : OperationType.CREATE, `users/${fbUser.uid}/journal/${id}`);
    }
  };

  const handleDeleteJournal = async (id: string) => {
    if (!fbUser) return;
    try {
      await deleteDoc(doc(db, 'users', fbUser.uid, 'journal', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${fbUser.uid}/journal/${id}`);
    }
  };

  // ─── Patterns ────────────────────────────────────────────────────────
  const handleSeedPreloadedPatterns = async () => {
    try {
      const batch = writeBatch(db);
      PRELOADED_PATTERNS.forEach((p) => {
        const ref = doc(db, 'patterns', `preloaded_${p.code}`);
        batch.set(ref, {
          ...p,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'patterns');
    }
  };

  const handleUpdatePatternFeedback = async (patternId: string, feedback: PatternFeedback) => {
    if (!member) return;
    try {
      const field = member.persona === 'zahra' ? 'feedbackZahra' : 'feedbackReza';
      await updateDoc(doc(db, 'patterns', patternId), {
        [field]: feedback,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `patterns/${patternId}`);
    }
  };

  const handleSaveAiPatterns = async (
    generated: Omit<PatternRecord, 'id' | 'createdAt' | 'updatedAt'>[]
  ) => {
    try {
      const batch = writeBatch(db);
      generated.forEach((p) => {
        const id = makeSafeId('pat');
        batch.set(doc(db, 'patterns', id), {
          ...p,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'patterns');
    }
  };

  const handleTogglePatternConsent = async (consent: boolean) => {
    if (!member) return;
    try {
      const field = member.persona === 'zahra' ? 'aiPatternConsentZahra' : 'aiPatternConsentReza';
      await updateDoc(doc(db, 'couple_settings', 'main'), {
        [field]: consent,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'couple_settings/main');
    }
  };

  // ─── Happiness Items ─────────────────────────────────────────────────
  const handleSaveHappinessItem = async (params: {
    id: string | null;
    title: string;
    note: string;
    category: HappinessCategory;
  }) => {
    if (!fbUser || !member) return;
    const id = params.id || makeSafeId('hap');
    const ref = doc(db, 'happiness_items', id);
    try {
      if (params.id) {
        await updateDoc(ref, {
          title: clampStr(params.title, FIELD_LIMITS.title),
          note: clampStr(params.note, FIELD_LIMITS.happinessNote),
          category: params.category,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: fbUser.uid,
          persona: member.persona,
          title: clampStr(params.title, FIELD_LIMITS.title),
          note: clampStr(params.note, FIELD_LIMITS.happinessNote),
          category: params.category,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, params.id ? OperationType.UPDATE : OperationType.CREATE, `happiness_items/${id}`);
    }
  };

  const handleDeleteHappinessItem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'happiness_items', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `happiness_items/${id}`);
    }
  };

  // ─── Shared Notes & Settings ─────────────────────────────────────────
  const handleAddSharedNote = async (params: {
    title: string;
    content: string;
    noteType: SharedNote['noteType'];
  }) => {
    if (!fbUser || !member) return;
    const id = makeSafeId('note');
    try {
      await setDoc(doc(db, 'shared_notes', id), {
        authorUid: fbUser.uid,
        authorPersona: member.persona,
        title: clampStr(params.title, FIELD_LIMITS.title),
        content: clampStr(params.content, FIELD_LIMITS.sharedNoteContent),
        noteType: params.noteType,
        acceptedZahra: member.persona === 'zahra' && params.noteType === 'agreement',
        acceptedReza: member.persona === 'reza' && params.noteType === 'agreement',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `shared_notes/${id}`);
    }
  };

  const handleToggleNoteAcceptance = async (note: SharedNote) => {
    if (!member) return;
    try {
      const field = member.persona === 'zahra' ? 'acceptedZahra' : 'acceptedReza';
      const current = member.persona === 'zahra' ? note.acceptedZahra : note.acceptedReza;
      await updateDoc(doc(db, 'shared_notes', note.id), {
        [field]: !current,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shared_notes/${note.id}`);
    }
  };

  const handleDeleteSharedNote = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'shared_notes', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `shared_notes/${id}`);
    }
  };

  const handleSaveInviteEmails = async (zahraEmail: string, rezaEmail: string) => {
    try {
      await updateDoc(doc(db, 'couple_settings', 'main'), {
        zahraEmail: clampStr(zahraEmail, FIELD_LIMITS.email),
        rezaEmail: clampStr(rezaEmail, FIELD_LIMITS.email),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'couple_settings/main');
    }
  };

  const handleSwitchPersonaAdmin = async (nextPersona: Persona) => {
    if (!fbUser || !member) return;
    const nextName = nextPersona === 'zahra' ? 'زهرا' : 'رضا';
    try {
      await updateDoc(doc(db, 'members', fbUser.uid), {
        persona: nextPersona,
        displayName: nextName,
        updatedAt: serverTimestamp(),
      });
      setMember({ ...member, persona: nextPersona, displayName: nextName });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `members/${fbUser.uid}`);
    }
  };

  // ─── Render Gates ────────────────────────────────────────────────────
  if (!authReady || gateMode === 'loading') {
    return (
      <div className="min-h-screen bg-[#F6F2EC] flex items-center justify-center">
        <span className="font-wordmark text-lg tracking-[0.08em] text-[#6E1F2A]">
          THE BUTTON
        </span>
      </div>
    );
  }

  if (gateMode !== 'ready' || !member || !fbUser) {
    return (
      <AuthGate
        mode={gateMode === 'ready' ? 'signed_out' : gateMode}
        userEmail={fbUser?.email || ''}
        coupleSettings={coupleSettings}
        suggestedPersona={suggestedPersona}
        errorMsg={authError}
        busy={authBusy}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onClaimAccount={handleClaimAccount}
      />
    );
  }

  return (
    <AppShell
      activeView={activeView}
      onNavigate={(view) => {
        setActiveDraft(null);
        setActiveView(view);
      }}
      member={member}
      unreadInboxCount={unreadInboxCount}
    >
      {activeView === 'home' && (
        <HomePage
          member={member}
          unreadInboxCount={unreadInboxCount}
          sentCount={sentReports.length}
          journalCount={journalEntries.length}
          patternCount={patterns.length}
          happinessCount={happinessItems.length}
          sharedCount={allSharedReports.length}
          recentDrafts={recentDrafts}
          onStartRed={() => {
            setActiveDraft(null);
            setActiveView('red_flow');
          }}
          onStartYellow={() => {
            setActiveDraft(null);
            setActiveView('yellow_flow');
          }}
          onResumeDraft={(draft) => {
            setActiveDraft(draft);
            setActiveView(draft.reportType === 'red' ? 'red_flow' : 'yellow_flow');
          }}
          onNavigate={(view) => setActiveView(view)}
        />
      )}

      {activeView === 'red_flow' && (
        <RedButtonFlow
          member={member}
          initialDraft={activeDraft?.reportType === 'red' ? activeDraft : null}
          onSaveDraft={(id, title, step, status, payload, linkedId) =>
            handleSavePrivateReport('red', id, title, step, status, payload, linkedId)
          }
          onShareReport={(params) => handleShareReport('red', params)}
          onClose={() => {
            setActiveDraft(null);
            setActiveView('home');
          }}
        />
      )}

      {activeView === 'yellow_flow' && (
        <YellowButtonFlow
          member={member}
          initialDraft={activeDraft?.reportType === 'yellow' ? activeDraft : null}
          onSaveDraft={(id, title, step, status, payload, linkedId) =>
            handleSavePrivateReport('yellow', id, title, step, status, payload, linkedId)
          }
          onShareReport={(params) => handleShareReport('yellow', params)}
          onClose={() => {
            setActiveDraft(null);
            setActiveView('home');
          }}
        />
      )}

      {activeView === 'inbox' && (
        <InboxView
          incomingReports={incomingReports}
          onOpenReport={(r) => void handleOpenSharedReport(r)}
        />
      )}

      {activeView === 'sent' && (
        <SentReportsView
          sentReports={sentReports}
          privateDrafts={privateReports}
          onOpenReport={(r) => void handleOpenSharedReport(r)}
          onResumeDraft={(draft) => {
            setActiveDraft(draft);
            setActiveView(draft.reportType === 'red' ? 'red_flow' : 'yellow_flow');
          }}
          onDeleteDraft={(id) => void handleDeletePrivateDraft(id)}
        />
      )}

      {activeView === 'thread' && activeThreadReport && (
        <ThreadView
          report={activeThreadReport}
          messages={threadMessages}
          member={member}
          onBack={() => setActiveView('inbox')}
          onUpdateStatus={handleUpdateThreadStatus}
          onSaveDraftResponse={handleSaveDraftResponse}
          onSubmitResponse={handleSubmitResponse}
          onAddMessage={handleAddThreadMessage}
          onSaveMutualSummary={handleSaveMutualSummary}
          onAcceptAgreement={handleAcceptAgreement}
          onDeleteReport={handleDeleteSharedReport}
        />
      )}

      {activeView === 'journal' && (
        <JournalView
          entries={journalEntries}
          onSaveEntry={handleSaveJournal}
          onDeleteEntry={handleDeleteJournal}
        />
      )}

      {activeView === 'patterns' && (
        <PatternsView
          patterns={patterns}
          member={member}
          coupleSettings={coupleSettings}
          sharedReports={allSharedReports}
          onSeedPreloaded={handleSeedPreloadedPatterns}
          onUpdateFeedback={handleUpdatePatternFeedback}
          onTogglePatternConsent={handleTogglePatternConsent}
          onSaveAiPatterns={handleSaveAiPatterns}
        />
      )}

      {activeView === 'happiness' && (
        <HappinessView
          items={happinessItems}
          member={member}
          onSaveItem={handleSaveHappinessItem}
          onDeleteItem={handleDeleteHappinessItem}
        />
      )}

      {activeView === 'shared_space' && (
        <SharedSpaceView
          sharedReports={allSharedReports}
          sharedNotes={sharedNotes}
          member={member}
          onOpenReport={(r) => void handleOpenSharedReport(r)}
          onAddSharedNote={handleAddSharedNote}
          onToggleNoteAcceptance={handleToggleNoteAcceptance}
          onDeleteSharedNote={handleDeleteSharedNote}
        />
      )}

      {activeView === 'settings' && (
        <SettingsView
          member={member}
          coupleSettings={coupleSettings}
          onSaveInviteEmails={handleSaveInviteEmails}
          onTogglePatternConsent={handleTogglePatternConsent}
          onSwitchPersonaAdmin={handleSwitchPersonaAdmin}
          onSignOut={handleSignOut}
        />
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
