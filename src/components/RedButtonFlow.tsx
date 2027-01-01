import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Lock, Plus, Save, Send, Trash2 } from 'lucide-react';
import {
  DEFAULT_RED_PAYLOAD,
  EXAMPLE_DIRECT_QUESTIONS,
  OTHER_PERSONA,
  PERSONA_LABELS,
  RED_EMOTIONS,
  RED_NEEDS,
  RED_URGES,
  SHARED_SECTION_LABELS,
} from '../data/constants';
import type {
  DirectQuestion,
  MemberProfile,
  PrivateReport,
  RedReportPayload,
  StressLoadData,
} from '../lib/types';
import {
  CheckRow,
  IntensitySlider,
  MultiSelectOptions,
  SingleSelectRow,
  TextAreaField,
  TextInputField,
} from './FormPrimitives';

interface RedButtonFlowProps {
  member: MemberProfile;
  initialDraft: PrivateReport | null;
  onSaveDraft: (draftId: string | null, title: string, step: number, status: 'draft' | 'saved_private' | 'shared', payload: RedReportPayload, linkedSharedId?: string) => Promise<string>;
  onShareReport: (params: {
    draftId: string;
    title: string;
    sharedSections: string[];
    incidentData: Record<string, unknown>;
    directQuestions: DirectQuestion[];
  }) => Promise<string>;
  onClose: () => void;
}

const STEP_TITLES = [
  'چی اتفاق افتاد؟',
  'شدت احساسات',
  'تخلیه احساسی خصوصی',
  'پشت این واکنش چیه؟',
  'فشارهای بیرونی من',
  'بررسی واقعیت',
  'الان دوست داری چه کاری بکنی؟',
  'الان به چه چیزی نیاز داری؟',
  'پیش‌نمایش و ارسال یا نگهداری خصوصی',
];

function computeStressSummary(s: StressLoadData): string {
  if (s.noSignificantStress) {
    return 'در حال حاضر فشار بیرونی قابل‌توجهی ثبت نشده است.';
  }
  const parts: string[] = [];
  if (s.physical.sleepHours || s.physical.sleepDeficitDays || s.physical.fatigue || s.physical.illnessOrPain || s.physical.extraCaffeine || s.physical.routineChange) {
    const items: string[] = [];
    if (s.physical.sleepHours) items.push(`خواب: ${s.physical.sleepHours}`);
    if (s.physical.sleepQuality) items.push(`کیفیت خواب: ${s.physical.sleepQuality}`);
    if (s.physical.sleepDeficitDays) items.push(`کم‌خوابی: ${s.physical.sleepDeficitDays}`);
    if (s.physical.lastMeal) items.push(`آخرین وعده: ${s.physical.lastMeal}`);
    if (s.physical.fatigue) items.push('خستگی یا فرسودگی');
    if (s.physical.illnessOrPain) items.push('بیماری یا درد');
    if (s.physical.extraCaffeine) items.push('کافئین بیشتر از معمول');
    if (s.physical.routineChange) items.push('تغییر برنامه‌ی روزانه');
    if (items.length > 0) parts.push(`وضعیت جسمی: ${items.join('، ')}`);
  }
  if (s.health.startedOrStoppedMed || s.health.doseChange || s.health.missedMed || s.health.significantChange || s.health.note) {
    const items: string[] = [];
    if (s.health.startedOrStoppedMed) items.push('شروع یا قطع دارو');
    if (s.health.doseChange) items.push('تغییر دوز دارو');
    if (s.health.missedMed) items.push('فراموشی دوز دارو');
    if (s.health.significantChange) items.push('تغییر جسمی یا روانی قابل‌توجه');
    if (s.health.note) items.push(s.health.note);
    if (items.length > 0) parts.push(`سلامت و دارو: ${items.join('، ')}`);
  }
  if (s.work.upsettingIncident || s.work.hardInteraction || s.work.unusualPressure || s.work.outsideCriticismOrConflict || s.work.bigResponsibility || s.work.extraWorkload || s.work.note) {
    const items: string[] = [];
    if (s.work.upsettingIncident) items.push('اتفاق ناراحت‌کننده در کار/دانشگاه');
    if (s.work.hardInteraction) items.push('تعامل سخت با همکار، استاد، سوپروایزر یا بیمار');
    if (s.work.unusualPressure) items.push('فشار غیرمعمول');
    if (s.work.outsideCriticismOrConflict) items.push('انتقاد یا تعارض خارج از رابطه');
    if (s.work.bigResponsibility) items.push('مسئولیت یا نگرانی پیش‌رو');
    if (s.work.extraWorkload) items.push('حجم کار بالاتر از معمول');
    if (s.work.note) items.push(s.work.note);
    if (items.length > 0) parts.push(`فشار کاری و تحصیلی: ${items.join('، ')}`);
  }
  if (s.social.familyOrFriendIssue || s.social.loneliness || s.social.pastTriggered || s.social.financialOrPersonalWorry || s.social.recentDisappointment || s.social.other) {
    const items: string[] = [];
    if (s.social.familyOrFriendIssue) items.push('مشکل با خانواده یا دوستان');
    if (s.social.loneliness) items.push('احساس تنهایی یا قطع ارتباط');
    if (s.social.pastTriggered) items.push('زنده شدن تجربه‌ی ناراحت‌کننده‌ی قبلی');
    if (s.social.financialOrPersonalWorry) items.push('نگرانی مالی یا شخصی');
    if (s.social.recentDisappointment) items.push('ناامیدی یا اتفاق ناخوشایند اخیر');
    if (s.social.other) items.push(s.social.other);
    if (items.length > 0) parts.push(`فشار اجتماعی و شخصی: ${items.join('، ')}`);
  }
  if (s.notSure) parts.push('مطمئن نیستم چه فشارهای دیگری تأثیر داشته‌اند.');
  if (s.otherNote) parts.push(`توضیح دیگر: ${s.otherNote}`);

  if (parts.length === 0) return 'هنوز موردی در بخش فشارهای بیرونی انتخاب نشده است.';
  return parts.join('\n');
}

export function RedButtonFlow({
  member,
  initialDraft,
  onSaveDraft,
  onShareReport,
  onClose,
}: RedButtonFlowProps) {
  const [step, setStep] = useState(initialDraft?.currentStep || 1);
  const [draftId, setDraftId] = useState<string | null>(initialDraft?.id || null);
  const [title, setTitle] = useState(initialDraft?.title || '');
  const [payload, setPayload] = useState<RedReportPayload>(() =>
    initialDraft && initialDraft.reportType === 'red'
      ? (initialDraft.payload as RedReportPayload)
      : DEFAULT_RED_PAYLOAD()
  );
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const dirtyRef = useRef(false);

  const partnerName = PERSONA_LABELS[OTHER_PERSONA(member.persona)];

  const autoStressSummary = useMemo(
    () => computeStressSummary(payload.step5),
    [payload.step5]
  );

  const updatePayload = <K extends keyof RedReportPayload>(
    section: K,
    updater: (prev: RedReportPayload[K]) => RedReportPayload[K]
  ) => {
    dirtyRef.current = true;
    setPayload((prev) => ({
      ...prev,
      [section]: updater(prev[section]),
    }));
  };

  // Debounced autosave (never on keystroke, >= 1.8s after stopping edits)
  useEffect(() => {
    if (!dirtyRef.current) return;
    const timer = window.setTimeout(async () => {
      try {
        setSaveState('saving');
        const nextTitle =
          title.trim() ||
          payload.step1.whatHappened.trim().slice(0, 60) ||
          'گزارش دکمه قرمز';
        const id = await onSaveDraft(draftId, nextTitle, step, 'draft', {
          ...payload,
          step5: { ...payload.step5, privateSummary: autoStressSummary },
        });
        setDraftId(id);
        dirtyRef.current = false;
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [payload, title, step, draftId, onSaveDraft, autoStressSummary]);

  const handleManualSavePrivate = async () => {
    try {
      setSubmitting(true);
      setErrorMsg('');
      const nextTitle =
        title.trim() ||
        payload.step1.whatHappened.trim().slice(0, 60) ||
        'گزارش خصوصی دکمه قرمز';
      const id = await onSaveDraft(draftId, nextTitle, step, 'saved_private', {
        ...payload,
        step5: { ...payload.step5, privateSummary: autoStressSummary },
      });
      setDraftId(id);
      dirtyRef.current = false;
      setSaveState('saved');
      onClose();
    } catch {
      setErrorMsg('ذخیره‌ی خصوصی گزارش انجام نشد. دوباره امتحان کنید.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async () => {
    try {
      setSubmitting(true);
      setErrorMsg('');
      const finalTitle =
        title.trim() ||
        payload.step1.whatHappened.trim().slice(0, 60) ||
        'گفت‌وگو از مسیر THE BUTTON';
      const finalPayload: RedReportPayload = {
        ...payload,
        step5: { ...payload.step5, privateSummary: autoStressSummary },
      };
      const ensuredDraftId = await onSaveDraft(draftId, finalTitle, 9, 'draft', finalPayload);
      setDraftId(ensuredDraftId);

      const incidentData: Record<string, unknown> = {};
      if (payload.step9.sharedSections.includes('facts')) {
        incidentData.facts = payload.step1;
      }
      if (payload.step9.sharedSections.includes('emotions')) {
        incidentData.emotions = payload.step2;
      }
      if (payload.step9.shareEmotionalDump && payload.step3.emotionalDump.trim()) {
        incidentData.emotionalDump = payload.step3.emotionalDump;
      }
      if (payload.step9.sharedSections.includes('underneath')) {
        incidentData.underneath = payload.step4;
      }
      if (payload.step9.shareStressSummary) {
        incidentData.stressSummary = autoStressSummary;
      }
      if (payload.step9.sharedSections.includes('reality_check')) {
        incidentData.realityCheck = payload.step6;
      }
      if (payload.step9.sharedSections.includes('urges')) {
        incidentData.urges = payload.step7;
      }
      if (payload.step9.sharedSections.includes('needs')) {
        incidentData.needs = payload.step8;
      }

      const directQuestions: DirectQuestion[] = payload.step9.directQuestions
        .map((q) => q.trim())
        .filter(Boolean)
        .slice(0, 3)
        .map((q, idx) => ({
          id: `q_${idx + 1}`,
          question: q,
          answerStatus: 'unanswered',
          answerText: '',
        }));

      const sharedId = await onShareReport({
        draftId: ensuredDraftId,
        title: finalTitle,
        sharedSections: [
          ...payload.step9.sharedSections,
          ...(payload.step9.shareEmotionalDump ? ['emotional_dump'] : []),
          ...(payload.step9.shareStressSummary ? ['stress_summary'] : []),
        ],
        incidentData,
        directQuestions,
      });

      await onSaveDraft(ensuredDraftId, finalTitle, 9, 'shared', finalPayload, sharedId);
      dirtyRef.current = false;
    } catch {
      setErrorMsg('ارسال گزارش با خطا روبه‌رو شد. لطفاً دوباره امتحان کنید.');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleInList = (list: string[], item: string) =>
    list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

  const progressPct = Math.round((step / 9) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-gentle">
      {/* Header & Progress */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-[#665D56] hover:text-[#24201E] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به خانه</span>
          </button>
          <span className="text-xs text-[#665D56] tabular-nums">
            {saveState === 'saving'
              ? 'در حال ذخیره‌ی پیش‌نویس…'
              : saveState === 'saved'
              ? 'پیش‌نویس خصوصی ذخیره شد'
              : saveState === 'error'
              ? 'خطا در ذخیره خودکار'
              : 'همه‌ی بخش‌ها فعلاً فقط برای خودت قابل مشاهده‌اند'}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-wordmark text-xs tracking-[0.08em] text-[#6E1F2A]">
              THE BUTTON
            </span>
            <span className="text-xs text-[#665D56] tabular-nums">
              گام {step.toLocaleString('fa-IR')} از ۹
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#E6DED3] overflow-hidden">
            <div
              className="h-full bg-[#6E1F2A] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#24201E] pt-1">
            {STEP_TITLES[step - 1]}
          </h1>
        </div>
      </div>

      {/* Step Body */}
      <div className="bg-white rounded-2xl border border-[#E2DBD1] p-6 sm:p-8 space-y-6">
        {step === 1 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              تلاش کن اول فقط اتفاق‌های قابل مشاهده رو بنویسی، قبل از اینکه سراغ تفسیر و برداشت
              بری.
            </p>
            <TextInputField
              label="عنوان کوتاه برای این یادداشت (اختیاری)"
              value={title}
              onChange={(v) => {
                dirtyRef.current = true;
                setTitle(v);
              }}
              placeholder="مثلاً: گفت‌وگوی دیشب"
            />
            <TextAreaField
              label="دقیقاً چی اتفاق افتاد؟"
              value={payload.step1.whatHappened}
              onChange={(v) => updatePayload('step1', (p) => ({ ...p, whatHappened: v }))}
              rows={4}
            />
            <TextAreaField
              label="چه چیزی گفته شد یا چه رفتاری اتفاق افتاد؟"
              value={payload.step1.whatWasSaid}
              onChange={(v) => updatePayload('step1', (p) => ({ ...p, whatWasSaid: v }))}
            />
            <TextInputField
              label="این اتفاق چه زمانی افتاد؟"
              value={payload.step1.whenHappened}
              onChange={(v) => updatePayload('step1', (p) => ({ ...p, whenHappened: v }))}
              placeholder="مثلاً: دیشب حدود ساعت ۱۲"
            />
            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#24201E]">
                آیا درباره‌ی یک اتفاق مشخص صحبت می‌کنی یا مجموعه‌ای از اتفاقات؟
              </span>
              <SingleSelectRow
                value={payload.step1.eventScope}
                onChange={(v) =>
                  updatePayload('step1', (p) => ({ ...p, eventScope: v as 'single' | 'multiple' }))
                }
                options={[
                  { value: 'single', label: 'یک اتفاق مشخص' },
                  { value: 'multiple', label: 'مجموعه‌ای از اتفاقات' },
                ]}
              />
            </div>
            <TextAreaField
              label="آیا قبلاً هم اتفاق مشابهی افتاده؟"
              value={payload.step1.happenedBefore}
              onChange={(v) => updatePayload('step1', (p) => ({ ...p, happenedBefore: v }))}
              rows={2}
            />
            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#24201E]">
                آیا این یک الگوی تکرارشونده است؟
              </span>
              <SingleSelectRow
                value={payload.step1.isRecurringPattern}
                onChange={(v) =>
                  updatePayload('step1', (p) => ({
                    ...p,
                    isRecurringPattern: v as 'yes' | 'no' | 'unsure',
                  }))
                }
                options={[
                  { value: 'yes', label: 'بله، تکرار شده' },
                  { value: 'no', label: 'نه، اولین باره' },
                  { value: 'unsure', label: 'مطمئن نیستم' },
                ]}
              />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="divide-y divide-[#E2DBD1]">
              <IntensitySlider
                label="شدت کلی ناراحتی"
                value={payload.step2.distressLevel}
                onChange={(v) => updatePayload('step2', (p) => ({ ...p, distressLevel: v }))}
              />
              <IntensitySlider
                label="شدت عصبانیت"
                value={payload.step2.angerLevel}
                onChange={(v) => updatePayload('step2', (p) => ({ ...p, angerLevel: v }))}
              />
              <IntensitySlider
                label="شدت اضطراب"
                value={payload.step2.anxietyLevel}
                onChange={(v) => updatePayload('step2', (p) => ({ ...p, anxietyLevel: v }))}
                tone="amber"
              />
            </div>

            <div className="space-y-3 pt-2">
              <span className="block text-sm font-medium text-[#24201E]">
                کدام احساس‌ها الان حضور دارند؟ (می‌تونی چند مورد انتخاب کنی)
              </span>
              <MultiSelectOptions
                options={RED_EMOTIONS}
                selected={payload.step2.emotions}
                onToggle={(opt) =>
                  updatePayload('step2', (p) => ({
                    ...p,
                    emotions: toggleInList(p.emotions, opt),
                  }))
                }
              />
              {payload.step2.emotions.includes('سایر موارد') && (
                <TextInputField
                  label="چه احساس دیگری؟"
                  value={payload.step2.otherEmotion}
                  onChange={(v) => updatePayload('step2', (p) => ({ ...p, otherEmotion: v }))}
                />
              )}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="flex items-start gap-3 bg-[#FAF7F2] border border-[#E2DBD1] rounded-xl p-4 text-xs text-[#665D56] leading-relaxed">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#6E1F2A]" />
              <span>
                این بخش به‌صورت پیش‌فرض کاملاً خصوصی است و حتی هنگام ارسال گزارش، خودکار به
                اشتراک گذاشته نمی‌شود.
              </span>
            </div>
            <TextAreaField
              label="اگه قرار نبود نگران قضاوت شدن یا واکنش طرف مقابل باشی، دقیقاً چی می‌گفتی؟"
              value={payload.step3.emotionalDump}
              onChange={(v) => updatePayload('step3', (p) => ({ ...p, emotionalDump: v }))}
              rows={9}
              maxLength={8000}
              placeholder="بدون سانسور و نگرانی بنویس… اینجا فقط برای خودته."
            />
          </>
        )}

        {step === 4 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              این بخش به معنای اغراق در واکنش تو نیست؛ فقط کمک می‌کنه لایه‌های زیرین احساست رو
              روشن‌تر ببینی.
            </p>
            <TextAreaField
              label="بیشتر از همه چی ناراحتت کرد؟"
              value={payload.step4.whatHurtMost}
              onChange={(v) => updatePayload('step4', (p) => ({ ...p, whatHurtMost: v }))}
            />
            <TextAreaField
              label="از این اتفاق چه برداشتی کردی؟"
              value={payload.step4.interpretation}
              onChange={(v) => updatePayload('step4', (p) => ({ ...p, interpretation: v }))}
            />
            <TextAreaField
              label="این اتفاق باعث شد درباره‌ی احساس طرف مقابل نسبت به خودت به چی فکر کنی؟"
              value={payload.step4.thoughtAboutFeelings}
              onChange={(v) => updatePayload('step4', (p) => ({ ...p, thoughtAboutFeelings: v }))}
            />
            <TextAreaField
              label="بدترین چیزی که می‌ترسی این اتفاق معنی بده چیه؟"
              value={payload.step4.worstFearMeaning}
              onChange={(v) => updatePayload('step4', (p) => ({ ...p, worstFearMeaning: v }))}
            />
            <TextAreaField
              label={`دوست داری ${partnerName} دقیقاً چه چیزی رو درباره‌ی احساست بفهمه؟`}
              value={payload.step4.wantPartnerToUnderstand}
              onChange={(v) => updatePayload('step4', (p) => ({ ...p, wantPartnerToUnderstand: v }))}
            />
            <TextAreaField
              label="الان به چی نیاز داری؟"
              value={payload.step4.whatNeedNowText}
              onChange={(v) => updatePayload('step4', (p) => ({ ...p, whatNeedNowText: v }))}
              rows={2}
            />
            <TextAreaField
              label="آیا واقعاً می‌خوای رابطه رو تموم کنی یا فقط می‌خوای این احساس متوقف بشه؟"
              value={payload.step4.wantEndOrStopFeeling}
              onChange={(v) => updatePayload('step4', (p) => ({ ...p, wantEndOrStopFeeling: v }))}
              rows={2}
            />
            <TextAreaField
              label="اگر الان ناراحت نبودی، احتمالاً چه تصمیمی می‌گرفتی؟"
              value={payload.step4.ifNotUpsetDecision}
              onChange={(v) => updatePayload('step4', (p) => ({ ...p, ifNotUpsetDecision: v }))}
              rows={2}
            />
          </>
        )}

        {step === 5 && (
          <>
            <div className="space-y-1">
              <p className="text-xs text-[#8A7F76] ltr-inline text-right">My External Stress Load</p>
              <p className="text-sm text-[#665D56] leading-relaxed">
                گاهی اتفاقی که بین ما می‌افته، تنها چیزی نیست که روی واکنش عاطفی ما تأثیر
                گذاشته. ممکنه خستگی، فشار کاری یا اتفاقات دیگه هم در شدت احساسات نقش داشته
                باشن. این موضوع به معنی بی‌اعتبار بودن احساساتت نیست.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <CheckRow
                label="هیچ فشار قابل‌توجهی ندارم."
                checked={payload.step5.noSignificantStress}
                onChange={(v) =>
                  updatePayload('step5', (p) => ({ ...p, noSignificantStress: v }))
                }
              />
              <CheckRow
                label="مطمئن نیستم."
                checked={payload.step5.notSure}
                onChange={(v) => updatePayload('step5', (p) => ({ ...p, notSure: v }))}
              />
            </div>

            {!payload.step5.noSignificantStress && (
              <div className="space-y-8 pt-2">
                {/* A. Physical */}
                <div className="space-y-4 border-t border-[#E2DBD1] pt-6">
                  <h3 className="text-sm font-semibold text-[#24201E]">الف. وضعیت جسمی</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TextInputField
                      label="آخرین وعده‌ی غذایی چه زمانی بوده؟"
                      value={payload.step5.physical.lastMeal}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          physical: { ...p.physical, lastMeal: v },
                        }))
                      }
                    />
                    <TextInputField
                      label="چند ساعت خوابیدی؟"
                      value={payload.step5.physical.sleepHours}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          physical: { ...p.physical, sleepHours: v },
                        }))
                      }
                    />
                    <TextInputField
                      label="کیفیت خوابت چطور بوده؟"
                      value={payload.step5.physical.sleepQuality}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          physical: { ...p.physical, sleepQuality: v },
                        }))
                      }
                    />
                    <TextInputField
                      label="چند روزه خواب کافی نداشتی؟"
                      value={payload.step5.physical.sleepDeficitDays}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          physical: { ...p.physical, sleepDeficitDays: v },
                        }))
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <CheckRow
                      label="احساس خستگی یا فرسودگی دارم"
                      checked={payload.step5.physical.fatigue}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          physical: { ...p.physical, fatigue: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="بیماری، درد یا ناراحتی جسمی دارم"
                      checked={payload.step5.physical.illnessOrPain}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          physical: { ...p.physical, illnessOrPain: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="مصرف کافئینم بیشتر از معمول بوده"
                      checked={payload.step5.physical.extraCaffeine}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          physical: { ...p.physical, extraCaffeine: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="اخیراً برنامه‌ی روزانه‌ام تغییر کرده"
                      checked={payload.step5.physical.routineChange}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          physical: { ...p.physical, routineChange: v },
                        }))
                      }
                    />
                  </div>
                </div>

                {/* B. Medication & health */}
                <div className="space-y-4 border-t border-[#E2DBD1] pt-6">
                  <h3 className="text-sm font-semibold text-[#24201E]">ب. دارو و تغییرات سلامت</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <CheckRow
                      label="اخیراً دارویی رو شروع یا قطع کردم"
                      checked={payload.step5.health.startedOrStoppedMed}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          health: { ...p.health, startedOrStoppedMed: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="دوز دارویی تغییر کرده"
                      checked={payload.step5.health.doseChange}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          health: { ...p.health, doseChange: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="داروی معمولم رو فراموش کردم"
                      checked={payload.step5.health.missedMed}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          health: { ...p.health, missedMed: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="تغییر جسمی یا روانی قابل‌توجهی داشتم"
                      checked={payload.step5.health.significantChange}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          health: { ...p.health, significantChange: v },
                        }))
                      }
                    />
                  </div>
                </div>

                {/* C. Work & Academic */}
                <div className="space-y-4 border-t border-[#E2DBD1] pt-6">
                  <h3 className="text-sm font-semibold text-[#24201E]">ج. فشار کاری و تحصیلی</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <CheckRow
                      label="اتفاق ناراحت‌کننده‌ای در محل کار یا دانشگاه افتاده"
                      checked={payload.step5.work.upsettingIncident}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          work: { ...p.work, upsettingIncident: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="تعامل سختی با همکار، استاد، سوپروایزر یا بیمار داشتم"
                      checked={payload.step5.work.hardInteraction}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          work: { ...p.work, hardInteraction: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="اخیراً تحت فشار غیرمعمول بودم"
                      checked={payload.step5.work.unusualPressure}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          work: { ...p.work, unusualPressure: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="انتقاد، طرد شدن یا تعارضی خارج از رابطه تجربه کردم"
                      checked={payload.step5.work.outsideCriticismOrConflict}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          work: { ...p.work, outsideCriticismOrConflict: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="مسئولیت یا نگرانی مهمی پیش رو دارم"
                      checked={payload.step5.work.bigResponsibility}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          work: { ...p.work, bigResponsibility: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="حجم کار یا درس بیشتر از معمول بوده"
                      checked={payload.step5.work.extraWorkload}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          work: { ...p.work, extraWorkload: v },
                        }))
                      }
                    />
                  </div>
                </div>

                {/* D. Social & Personal */}
                <div className="space-y-4 border-t border-[#E2DBD1] pt-6">
                  <h3 className="text-sm font-semibold text-[#24201E]">د. فشار اجتماعی و شخصی</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <CheckRow
                      label="با خانواده یا دوستت مشکلی داشتی"
                      checked={payload.step5.social.familyOrFriendIssue}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          social: { ...p.social, familyOrFriendIssue: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="احساس تنهایی یا قطع ارتباط با دیگران"
                      checked={payload.step5.social.loneliness}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          social: { ...p.social, loneliness: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="چیزی تجربه‌های ناراحت‌کننده‌ی قبلی رو زنده کرده"
                      checked={payload.step5.social.pastTriggered}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          social: { ...p.social, pastTriggered: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="نگرانی مالی، خانوادگی یا شخصی"
                      checked={payload.step5.social.financialOrPersonalWorry}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          social: { ...p.social, financialOrPersonalWorry: v },
                        }))
                      }
                    />
                    <CheckRow
                      label="اخیراً ناامیدی یا اتفاق ناخوشایندی تجربه کردم"
                      checked={payload.step5.social.recentDisappointment}
                      onChange={(v) =>
                        updatePayload('step5', (p) => ({
                          ...p,
                          social: { ...p.social, recentDisappointment: v },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            <TextInputField
              label="مورد دیگری هست؟"
              value={payload.step5.otherNote}
              onChange={(v) => updatePayload('step5', (p) => ({ ...p, otherNote: v }))}
            />

            <div className="rounded-xl bg-[#FAF7F2] border border-[#E2DBD1] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#6E1F2A]">
                <Lock className="w-3.5 h-3.5" />
                <span>خلاصه‌ی خصوصی فشارهای بیرونی من</span>
              </div>
              <p className="text-xs text-[#24201E] whitespace-pre-line leading-relaxed">
                {autoStressSummary}
              </p>
            </div>
          </>
        )}

        {step === 6 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              واقعیت‌ها در برابر برداشت‌ها. قرار نیست حتماً تفسیر مثبت پیدا کنی؛ فقط ببین چی
              مسلّمه و چی حدس یا برداشته.
            </p>
            <TextAreaField
              label="دقیقاً چه چیزهایی رو با اطمینان می‌دونی؟"
              value={payload.step6.knownForSure}
              onChange={(v) => updatePayload('step6', (p) => ({ ...p, knownForSure: v }))}
            />
            <TextAreaField
              label="چه چیزهایی برداشت یا تفسیر تو هستن؟"
              value={payload.step6.interpretations}
              onChange={(v) => updatePayload('step6', (p) => ({ ...p, interpretations: v }))}
            />
            <TextAreaField
              label="چه شواهدی از برداشتت حمایت می‌کنن؟"
              value={payload.step6.supportingEvidence}
              onChange={(v) => updatePayload('step6', (p) => ({ ...p, supportingEvidence: v }))}
              rows={2}
            />
            <TextAreaField
              label="چه شواهدی ممکنه با برداشتت تناقض داشته باشن؟"
              value={payload.step6.contradictingEvidence}
              onChange={(v) => updatePayload('step6', (p) => ({ ...p, contradictingEvidence: v }))}
              rows={2}
            />
            <TextAreaField
              label="آیا توضیح احتمالی دیگه‌ای هم وجود داره؟"
              value={payload.step6.alternativeExplanation}
              onChange={(v) => updatePayload('step6', (p) => ({ ...p, alternativeExplanation: v }))}
              rows={2}
            />
            <TextAreaField
              label="اگر یک دوست همین موقعیت رو برات تعریف می‌کرد، بهش چی می‌گفتی؟"
              value={payload.step6.adviceToFriend}
              onChange={(v) => updatePayload('step6', (p) => ({ ...p, adviceToFriend: v }))}
              rows={2}
            />
          </>
        )}

        {step === 7 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              هیچ‌کس جلوی تصمیم تو رو نمی‌گیره؛ این بخش فقط کمک می‌کنه آگاهانه تصمیم بگیری نه از
              روی لحظه.
            </p>
            <MultiSelectOptions
              options={RED_URGES}
              selected={payload.step7.urges}
              onToggle={(opt) =>
                updatePayload('step7', (p) => ({ ...p, urges: toggleInList(p.urges, opt) }))
              }
            />
            <TextAreaField
              label="آیا هنوز هم می‌خوای همین کار رو انجام بدی؟"
              value={payload.step7.stillWantToDoIt}
              onChange={(v) => updatePayload('step7', (p) => ({ ...p, stillWantToDoIt: v }))}
              rows={2}
            />
            <TextAreaField
              label="آیا ترجیح می‌دی قبل از تصمیم‌گیری کمی صبر کنی؟"
              value={payload.step7.preferToWait}
              onChange={(v) => updatePayload('step7', (p) => ({ ...p, preferToWait: v }))}
              rows={2}
            />
            <TextAreaField
              label="آیا این تصمیم از یک خواسته‌ی پایدار میاد یا از شدت احساس فعلی؟"
              value={payload.step7.stableOrIntense}
              onChange={(v) => updatePayload('step7', (p) => ({ ...p, stableOrIntense: v }))}
              rows={2}
            />
          </>
        )}

        {step === 8 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              این موارد درخواست هستند، نه وظیفه یا اجبار. روشن بودن نیازت کمک می‌کنه{' '}
              {partnerName} بدونه الان چطور می‌تونه همراهیت کنه.
            </p>
            <MultiSelectOptions
              options={RED_NEEDS}
              selected={payload.step8.selectedNeeds}
              onToggle={(opt) =>
                updatePayload('step8', (p) => ({
                  ...p,
                  selectedNeeds: toggleInList(p.selectedNeeds, opt),
                }))
              }
            />
            <TextInputField
              label="اگر به زمان یا فاصله نیاز داری، چه مدتی برات خوبه؟ (اختیاری)"
              value={payload.step8.customDuration}
              onChange={(v) => updatePayload('step8', (p) => ({ ...p, customDuration: v }))}
              placeholder="مثلاً: ۲ ساعت، تا فردا صبح"
            />
            {payload.step8.selectedNeeds.includes('مورد دیگری.') && (
              <TextAreaField
                label="نیاز دیگه رو توضیح بده"
                value={payload.step8.otherNeed}
                onChange={(v) => updatePayload('step8', (p) => ({ ...p, otherNeed: v }))}
                rows={2}
              />
            )}
          </>
        )}

        {step === 9 && (
          <div className="space-y-6">
            <p className="text-sm text-[#665D56] leading-relaxed">
              انتخاب کن کدام بخش‌ها برای {partnerName} ارسال شوند. تخلیه احساسی و خلاصه فشارهای
              بیرونی به‌صورت پیش‌فرض خصوصی باقی می‌مانند.
            </p>

            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-[#24201E]">
                بخش‌هایی که می‌خوای به اشتراک گذاشته بشن:
              </span>
              {SHARED_SECTION_LABELS.map((sec) => (
                <CheckRow
                  key={sec.key}
                  label={sec.label}
                  checked={payload.step9.sharedSections.includes(sec.key)}
                  onChange={() =>
                    updatePayload('step9', (p) => ({
                      ...p,
                      sharedSections: toggleInList(p.sharedSections, sec.key),
                    }))
                  }
                />
              ))}
              <div className="pt-2 space-y-2.5 border-t border-[#E2DBD1]">
                <CheckRow
                  label="تخلیه احساسی خصوصی (بخش ۳) هم ارسال شود — پیش‌فرض: خصوصی"
                  checked={payload.step9.shareEmotionalDump}
                  onChange={(v) =>
                    updatePayload('step9', (p) => ({ ...p, shareEmotionalDump: v }))
                  }
                />
                <CheckRow
                  label="خلاصه‌ی فشارهای بیرونی من (بخش ۵) هم ارسال شود — پیش‌فرض: خصوصی"
                  checked={payload.step9.shareStressSummary}
                  onChange={(v) =>
                    updatePayload('step9', (p) => ({ ...p, shareStressSummary: v }))
                  }
                />
              </div>
            </div>

            {/* Direct Questions (up to 3) */}
            <div className="space-y-3 pt-4 border-t border-[#E2DBD1]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-[#24201E]">
                  سؤال‌های مستقیم از {partnerName} (حداکثر ۳ سؤال)
                </span>
                {payload.step9.directQuestions.length < 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      updatePayload('step9', (p) => ({
                        ...p,
                        directQuestions: [...p.directQuestions, ''],
                      }))
                    }
                    className="text-xs font-medium text-[#6E1F2A] flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن سؤال</span>
                  </button>
                )}
              </div>

              {payload.step9.directQuestions.map((q, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={q}
                    maxLength={400}
                    onChange={(e) =>
                      updatePayload('step9', (p) => ({
                        ...p,
                        directQuestions: p.directQuestions.map((item, i) =>
                          i === idx ? e.target.value : item
                        ),
                      }))
                    }
                    placeholder={`سؤال ${(idx + 1).toLocaleString('fa-IR')}`}
                    className="flex-1 min-h-[44px] rounded-xl bg-white border border-[#E2DBD1] px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#6E1F2A]/20 focus:border-[#6E1F2A]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updatePayload('step9', (p) => ({
                        ...p,
                        directQuestions: p.directQuestions.filter((_, i) => i !== idx),
                      }))
                    }
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E2DBD1] text-[#665D56] hover:text-[#8C202E] cursor-pointer"
                    aria-label="حذف سؤال"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <div className="space-y-1.5 pt-1">
                <p className="text-xs text-[#665D56]">نمونه سؤال‌های آماده:</p>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_DIRECT_QUESTIONS.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() =>
                        updatePayload('step9', (p) => {
                          const existingEmpty = p.directQuestions.findIndex((i) => !i.trim());
                          if (existingEmpty !== -1) {
                            return {
                              ...p,
                              directQuestions: p.directQuestions.map((i, idx) =>
                                idx === existingEmpty ? ex : i
                              ),
                            };
                          }
                          if (p.directQuestions.length < 3) {
                            return { ...p, directQuestions: [...p.directQuestions, ex] };
                          }
                          return p;
                        })
                      }
                      className="text-xs px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E2DBD1] text-[#24201E] hover:border-[#6E1F2A]/40 cursor-pointer"
                    >
                      + {ex}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-[#8C202E] bg-[#F3E8E9] border border-[#DFC4C8] rounded-xl px-4 py-3">
                {errorMsg}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#E2DBD1]">
              <button
                type="button"
                disabled={submitting}
                onClick={handleManualSavePrivate}
                className="min-h-[48px] rounded-xl border border-[#E2DBD1] bg-[#FAF7F2] text-sm font-medium text-[#24201E] hover:bg-[#EFE9E0] transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>ذخیره خصوصی (بدون ارسال)</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleShare}
                className="min-h-[48px] rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'در حال ارسال…' : `ارسال برای ${partnerName}`}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Step Navigation */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => (step > 1 ? setStep(step - 1) : onClose())}
          className="min-h-[44px] px-5 rounded-xl border border-[#E2DBD1] bg-white text-sm font-medium text-[#24201E] hover:bg-[#FAF7F2] transition-colors flex items-center gap-2 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>{step > 1 ? 'مرحله قبل' : 'انصراف'}</span>
        </button>

        {step < 9 && (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="min-h-[44px] px-6 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] transition-colors flex items-center gap-2 cursor-pointer"
          >
            <span>مرحله بعد</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        {step === 9 && (
          <span className="text-xs text-[#665D56] flex items-center gap-1">
            <Check className="w-3.5 h-3.5 text-[#6E1F2A]" />
            <span>آماده‌ی تصمیم نهایی</span>
          </span>
        )}
      </div>
    </div>
  );
}
