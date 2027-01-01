import type { Timestamp } from 'firebase/firestore';

export type Persona = 'zahra' | 'reza';

export type AppView =
  | 'home'
  | 'red_flow'
  | 'yellow_flow'
  | 'journal'
  | 'inbox'
  | 'sent'
  | 'thread'
  | 'patterns'
  | 'happiness'
  | 'shared_space'
  | 'settings';

export type ReportType = 'red' | 'yellow';

export type SharedReportStatus =
  | 'sent'
  | 'awaiting_response'
  | 'responding'
  | 'answered'
  | 'paused'
  | 'resolved';

export type DirectAnswerStatus =
  | 'unanswered'
  | 'yes'
  | 'no'
  | 'partially'
  | 'unsure';

export type PatternFeedback =
  | 'unreviewed'
  | 'looks_right'
  | 'partially_right'
  | 'disagree'
  | 'not_enough_info';

export type HappinessCategory =
  | 'alone'
  | 'friends_family'
  | 'partner'
  | 'relaxing'
  | 'creative'
  | 'physical'
  | 'daily_joys';

export type JournalEntryType =
  | 'reflection'
  | 'unsent'
  | 'observation'
  | 'progress'
  | 'free';

export interface CoupleSettings {
  adminUid: string;
  adminEmail: string;
  zahraEmail: string;
  rezaEmail: string;
  aiPatternConsentZahra: boolean;
  aiPatternConsentReza: boolean;
  updatedAt?: Timestamp;
}

export interface MemberProfile {
  uid: string;
  persona: Persona;
  displayName: string;
  email: string;
  aiJournalConsent: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PartnerDirectoryEntry {
  uid: string;
  persona: Persona;
  displayName: string;
  updatedAt?: Timestamp;
}

export interface JournalEntry {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  entryType: JournalEntryType;
  moodTag: string;
  aiAuthorized: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DirectQuestion {
  id: string;
  question: string;
  answerStatus: DirectAnswerStatus;
  answerText: string;
}

export interface StressLoadData {
  noSignificantStress: boolean;
  notSure: boolean;
  otherNote: string;
  physical: {
    lastMeal: string;
    sleepHours: string;
    sleepQuality: string;
    sleepDeficitDays: string;
    fatigue: boolean;
    illnessOrPain: boolean;
    extraCaffeine: boolean;
    routineChange: boolean;
    note: string;
  };
  health: {
    startedOrStoppedMed: boolean;
    doseChange: boolean;
    missedMed: boolean;
    significantChange: boolean;
    note: string;
  };
  work: {
    upsettingIncident: boolean;
    hardInteraction: boolean;
    unusualPressure: boolean;
    outsideCriticismOrConflict: boolean;
    bigResponsibility: boolean;
    extraWorkload: boolean;
    note: string;
  };
  social: {
    familyOrFriendIssue: boolean;
    loneliness: boolean;
    pastTriggered: boolean;
    financialOrPersonalWorry: boolean;
    recentDisappointment: boolean;
    other: string;
  };
  privateSummary: string;
}

export interface RedReportPayload {
  step1: {
    whatHappened: string;
    whatWasSaid: string;
    whenHappened: string;
    eventScope: 'single' | 'multiple' | '';
    happenedBefore: string;
    isRecurringPattern: 'yes' | 'no' | 'unsure' | '';
  };
  step2: {
    distressLevel: number;
    angerLevel: number;
    anxietyLevel: number;
    emotions: string[];
    otherEmotion: string;
  };
  step3: {
    emotionalDump: string;
  };
  step4: {
    whatHurtMost: string;
    interpretation: string;
    thoughtAboutFeelings: string;
    worstFearMeaning: string;
    wantPartnerToUnderstand: string;
    whatNeedNowText: string;
    wantEndOrStopFeeling: string;
    ifNotUpsetDecision: string;
  };
  step5: StressLoadData;
  step6: {
    knownForSure: string;
    interpretations: string;
    supportingEvidence: string;
    contradictingEvidence: string;
    alternativeExplanation: string;
    repeatedBefore: string;
    adviceToFriend: string;
  };
  step7: {
    urges: string[];
    stillWantToDoIt: string;
    preferToWait: string;
    stableOrIntense: string;
  };
  step8: {
    selectedNeeds: string[];
    customDuration: string;
    otherNeed: string;
  };
  step9: {
    sharedSections: string[];
    shareEmotionalDump: boolean;
    shareStressSummary: boolean;
    directQuestions: string[];
  };
}

export interface YellowReportPayload {
  step1: {
    trigger: string;
    whatHappened: string;
    whatAfraidOf: string;
    guessPartnerFeeling: string;
    whatUnclear: string;
  };
  step2: {
    anxietyLevel: number;
  };
  step3: {
    whatKnowForSure: string;
    whatGuessing: string;
    missingInfo: string;
    happenedBefore: string;
    supportingEvidence: string;
    alternativeExplanation: string;
  };
  step4: {
    factors: string[];
    otherFactor: string;
    privateSummary: string;
  };
  step5: {
    helpfulOptions: string[];
    noteForPartner: string;
    directQuestions: string[];
    shareStressSummary: boolean;
  };
}

export interface PrivateReport {
  id: string;
  ownerId: string;
  reportType: ReportType;
  title: string;
  currentStep: number;
  status: 'draft' | 'saved_private' | 'shared';
  linkedSharedReportId: string;
  payload: RedReportPayload | YellowReportPayload;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PartnerResponseData {
  // Red responder (private fields kept local during prep unless explicitly shared)
  privateReaction?: {
    firstReaction: string;
    impactfulPart: string;
    feelings: string[];
    otherFeeling: string;
    distressLevel: number;
    angerLevel: number;
  };
  understanding?: {
    whatHappened: string;
    whyPartnerUpset: string;
    partnerInterpretation: string;
    partnerNeed: string;
    whatPartnerWantsKnown: string;
  };
  factual?: {
    myPerspective: string;
    intention: string;
    unknownPart: string;
    agreeWith: string;
    disagreeWith: string;
    alternativeExplanation: string;
  };
  accountability?: {
    myPart: string;
    unnoticedImpact: string;
    canUnderstandImpact: string;
    doDifferentlyNextTime: string;
    anythingToApologize: string;
  };
  shareStressWithSender?: boolean;
  sharedStressSummary?: string;
  needsAndLimits?: {
    whatINeed: string;
    whatWasHard: string;
    needType: string;
    cannotOfferNow: string;
    requestFromPartner: string;
  };
  nextStepProposal?: string;
  finalMessage?: string;
  // Yellow responder
  anxietyResponse?: {
    whatTriggered: string;
    understandAmbiguity: string;
    whatPartnerMayNotKnow: string;
    myReality: string;
    interpretationAccuracy: 'accurate' | 'partially' | 'inaccurate' | '';
    canHonestyReassure: string;
    cannotPromise: string;
    myNeed: string;
    preventFutureMisunderstanding: string;
    selectedOption: string;
    closingMessage: string;
  };
}

export interface MutualSummaryData {
  sharedAccount: {
    agreedFacts: string[];
    disputedDetails: string[];
    unclearInfo: string[];
  };
  zahraPerspective: {
    feelings: string;
    interpretations: string;
    fears: string;
    needs: string;
    wantsPartnerToUnderstand: string;
  };
  rezaPerspective: {
    feelings: string;
    interpretations: string;
    fears: string;
    needs: string;
    wantsPartnerToUnderstand: string;
  };
  mutualUnderstandingPoints: string[];
  remainingDisagreements: string[];
  zahraAccountability: string;
  rezaAccountability: string;
  needsCompatibility: string;
  proposedAgreement: string;
  openItems: {
    topic: string;
    status: string;
  }[];
  finalNarrative: {
    whatHappened: string;
    zahraExperience: string;
    rezaExperience: string;
    sharedPoints: string;
    differences: string;
    eachNeeds: string;
    nextTimeAgreement: string;
    stillOpen: string;
  };
}

export interface SharedReport {
  id: string;
  senderUid: string;
  senderPersona: Persona;
  recipientPersona: Persona;
  recipientUid: string;
  reportType: ReportType;
  status: SharedReportStatus;
  title: string;
  sharedSections: string[];
  incidentData: Record<string, unknown>;
  directQuestions: DirectQuestion[];
  openedByRecipient: boolean;
  responseDraftStatus: 'none' | 'in_progress' | 'submitted';
  partnerResponse: PartnerResponseData;
  mutualSummary: MutualSummaryData | Record<string, never>;
  hasMutualSummary: boolean;
  agreementStatus: 'none' | 'proposed' | 'accepted_both';
  agreementZahraAccepted: boolean;
  agreementRezaAccepted: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ThreadMessage {
  id: string;
  reportId: string;
  senderUid: string;
  senderPersona: Persona;
  body: string;
  kind: 'followup' | 'pause_note' | 'correction_suggestion' | 'note';
  createdAt?: Timestamp;
}

export interface PatternRecord {
  id: string;
  code: string;
  nameEn: string;
  nameFa: string;
  isPreloaded: boolean;
  occurrenceCount: number;
  context: string;
  recentExamples: string[];
  commonTriggers: string[];
  zahraExperience: string;
  rezaExperience: string;
  zahraReaction: string;
  rezaReaction: string;
  needsInvolved: string[];
  alternativesZahra: string[];
  alternativesReza: string[];
  explorationQuestions: string[];
  notesDistinction: string;
  feedbackZahra: PatternFeedback;
  feedbackReza: PatternFeedback;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface HappinessItem {
  id: string;
  ownerId: string;
  persona: Persona;
  title: string;
  note: string;
  category: HappinessCategory;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SharedNote {
  id: string;
  authorUid: string;
  authorPersona: Persona;
  title: string;
  content: string;
  noteType: 'note' | 'agreement' | 'reminder';
  acceptedZahra: boolean;
  acceptedReza: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// Validation helpers synchronized with firebase-blueprint.json
export const FIELD_LIMITS = {
  title: 200,
  displayName: 80,
  email: 200,
  journalContent: 10000,
  moodTag: 60,
  messageBody: 4000,
  happinessNote: 600,
  sharedNoteContent: 4000,
} as const;

export function clampStr(val: string, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

export function makeSafeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}
