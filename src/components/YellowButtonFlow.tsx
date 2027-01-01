import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Save, Send } from 'lucide-react';
import {
  DEFAULT_YELLOW_PAYLOAD,
  OTHER_PERSONA,
  PERSONA_LABELS,
  YELLOW_EXTERNAL_FACTORS,
  YELLOW_HELP_OPTIONS,
} from '../data/constants';
import type {
  DirectQuestion,
  MemberProfile,
  PrivateReport,
  YellowReportPayload,
} from '../lib/types';
import {
  CheckRow,
  IntensitySlider,
  MultiSelectOptions,
  TextAreaField,
  TextInputField,
} from './FormPrimitives';

interface YellowButtonFlowProps {
  member: MemberProfile;
  initialDraft: PrivateReport | null;
  onSaveDraft: (
    draftId: string | null,
    title: string,
    step: number,
    status: 'draft' | 'saved_private' | 'shared',
    payload: YellowReportPayload,
    linkedSharedId?: string
  ) => Promise<string>;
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
  'چه چیزی اضطرابت رو فعال کرد؟',
  'شدت اضطراب',
  'واقعیت‌ها در برابر حدس‌ها',
  'عوامل بیرونی',
  'چه چیزی الان کمکت می‌کنه؟',
];

export function YellowButtonFlow({
  member,
  initialDraft,
  onSaveDraft,
  onShareReport,
  onClose,
}: YellowButtonFlowProps) {
  const [step, setStep] = useState(initialDraft?.currentStep || 1);
  const [draftId, setDraftId] = useState<string | null>(initialDraft?.id || null);
  const [title, setTitle] = useState(initialDraft?.title || '');
  const [payload, setPayload] = useState<YellowReportPayload>(() =>
    initialDraft && initialDraft.reportType === 'yellow'
      ? (initialDraft.payload as YellowReportPayload)
      : DEFAULT_YELLOW_PAYLOAD()
  );
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const dirtyRef = useRef(false);

  const partnerName = PERSONA_LABELS[OTHER_PERSONA(member.persona)];

  const updatePayload = <K extends keyof YellowReportPayload>(
    section: K,
    updater: (prev: YellowReportPayload[K]) => YellowReportPayload[K]
  ) => {
    dirtyRef.current = true;
    setPayload((prev) => ({ ...prev, [section]: updater(prev[section]) }));
  };

  useEffect(() => {
    if (!dirtyRef.current) return;
    const timer = window.setTimeout(async () => {
      try {
        setSaveState('saving');
        const nextTitle =
          title.trim() ||
          payload.step1.trigger.trim().slice(0, 60) ||
          'گزارش اضطراب';
        const id = await onSaveDraft(draftId, nextTitle, step, 'draft', payload);
        setDraftId(id);
        dirtyRef.current = false;
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [payload, title, step, draftId, onSaveDraft]);

  const toggleInList = (list: string[], item: string) =>
    list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

  const handleSavePrivate = async () => {
    try {
      setSubmitting(true);
      setErrorMsg('');
      const finalTitle =
        title.trim() ||
        payload.step1.trigger.trim().slice(0, 60) ||
        'یادداشت خصوصی اضطراب';
      await onSaveDraft(draftId, finalTitle, step, 'saved_private', payload);
      dirtyRef.current = false;
      onClose();
    } catch {
      setErrorMsg('ذخیره‌ی خصوصی انجام نشد.');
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
        payload.step1.trigger.trim().slice(0, 60) ||
        'درخواست روشن‌سازی / اضطراب';
      const ensuredDraftId = await onSaveDraft(draftId, finalTitle, 5, 'draft', payload);
      setDraftId(ensuredDraftId);

      const incidentData: Record<string, unknown> = {
        trigger: payload.step1,
        anxietyLevel: payload.step2.anxietyLevel,
        factsVsAssumptions: payload.step3,
        helpfulOptions: payload.step5.helpfulOptions,
        noteForPartner: payload.step5.noteForPartner,
      };
      if (payload.step5.shareStressSummary && (payload.step4.factors.length > 0 || payload.step4.otherFactor)) {
        incidentData.stressSummary = [...payload.step4.factors, payload.step4.otherFactor]
          .filter(Boolean)
          .join('، ');
      }

      const sharedId = await onShareReport({
        draftId: ensuredDraftId,
        title: finalTitle,
        sharedSections: ['anxiety_trigger', 'facts_vs_assumptions', 'helpful_options'],
        incidentData,
        directQuestions: [],
      });

      await onSaveDraft(ensuredDraftId, finalTitle, 5, 'shared', payload, sharedId);
      dirtyRef.current = false;
    } catch {
      setErrorMsg('ارسال گزارش با خطا روبه‌رو شد.');
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = Math.round((step / 5) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-gentle">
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
              ? 'در حال ذخیره…'
              : saveState === 'saved'
              ? 'ذخیره شد'
              : 'مسیر آرام و کوتاه اضطراب'}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-wordmark text-xs tracking-[0.08em] text-[#9C701B]">
              ANXIETY
            </span>
            <span className="text-xs text-[#665D56] tabular-nums">
              گام {step.toLocaleString('fa-IR')} از ۵
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#EFE5CC] overflow-hidden">
            <div
              className="h-full bg-[#B88625] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#24201E] pt-1">
            {STEP_TITLES[step - 1]}
          </h1>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5DAC1] p-6 sm:p-8 space-y-6">
        {step === 1 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              واقعاً اتفاقی افتاده یا ذهن داره جاهای خالی رو پر می‌کنه؟ آرام و بدون فشار بنویس.
            </p>
            <TextInputField
              label="عنوان کوتاه (اختیاری)"
              value={title}
              onChange={(v) => {
                dirtyRef.current = true;
                setTitle(v);
              }}
              placeholder="مثلاً: پیام آخر امروز"
            />
            <TextAreaField
              label="چی باعث اضطرابت شد؟"
              value={payload.step1.trigger}
              onChange={(v) => updatePayload('step1', (p) => ({ ...p, trigger: v }))}
              rows={3}
            />
            <TextAreaField
              label="دقیقاً چه اتفاقی افتاد؟"
              value={payload.step1.whatHappened}
              onChange={(v) => updatePayload('step1', (p) => ({ ...p, whatHappened: v }))}
              rows={3}
            />
            <TextAreaField
              label="از چه چیزی می‌ترسی؟"
              value={payload.step1.whatAfraidOf}
              onChange={(v) => updatePayload('step1', (p) => ({ ...p, whatAfraidOf: v }))}
              rows={2}
            />
            <TextAreaField
              label={`فکر می‌کنی ${partnerName} چه احساسی داره یا چه برداشتی کرده؟`}
              value={payload.step1.guessPartnerFeeling}
              onChange={(v) => updatePayload('step1', (p) => ({ ...p, guessPartnerFeeling: v }))}
              rows={2}
            />
            <TextAreaField
              label="چه چیزی هنوز برات نامشخصه؟"
              value={payload.step1.whatUnclear}
              onChange={(v) => updatePayload('step1', (p) => ({ ...p, whatUnclear: v }))}
              rows={2}
            />
          </>
        )}

        {step === 2 && (
          <IntensitySlider
            label="شدت اضطراب الان"
            value={payload.step2.anxietyLevel}
            onChange={(v) => updatePayload('step2', (p) => ({ ...p, anxietyLevel: v }))}
            tone="amber"
            lowLabel="آرام و خفیف"
            highLabel="بسیار بالا"
          />
        )}

        {step === 3 && (
          <>
            <TextAreaField
              label="چه چیزهایی رو واقعاً می‌دونی؟"
              value={payload.step3.whatKnowForSure}
              onChange={(v) => updatePayload('step3', (p) => ({ ...p, whatKnowForSure: v }))}
              rows={3}
            />
            <TextAreaField
              label="چه چیزهایی رو حدس می‌زنی؟"
              value={payload.step3.whatGuessing}
              onChange={(v) => updatePayload('step3', (p) => ({ ...p, whatGuessing: v }))}
              rows={3}
            />
            <TextAreaField
              label="چه اطلاعاتی رو نداری؟"
              value={payload.step3.missingInfo}
              onChange={(v) => updatePayload('step3', (p) => ({ ...p, missingInfo: v }))}
              rows={2}
            />
            <TextAreaField
              label="آیا قبلاً هم چنین موقعیتی اتفاق افتاده؟"
              value={payload.step3.happenedBefore}
              onChange={(v) => updatePayload('step3', (p) => ({ ...p, happenedBefore: v }))}
              rows={2}
            />
            <TextAreaField
              label="چه شواهدی از نگرانی تو حمایت می‌کنن؟"
              value={payload.step3.supportingEvidence}
              onChange={(v) => updatePayload('step3', (p) => ({ ...p, supportingEvidence: v }))}
              rows={2}
            />
            <TextAreaField
              label="چه توضیح احتمالی دیگه‌ای وجود داره؟"
              value={payload.step3.alternativeExplanation}
              onChange={(v) => updatePayload('step3', (p) => ({ ...p, alternativeExplanation: v }))}
              rows={2}
            />
          </>
        )}

        {step === 4 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              کدام عوامل بیرونی ممکنه روی حساسیت الان تو اثر گذاشته باشن؟
            </p>
            <MultiSelectOptions
              options={YELLOW_EXTERNAL_FACTORS}
              selected={payload.step4.factors}
              tone="amber"
              onToggle={(opt) =>
                updatePayload('step4', (p) => ({
                  ...p,
                  factors: toggleInList(p.factors, opt),
                }))
              }
            />
            <TextInputField
              label="مورد دیگر (اختیاری)"
              value={payload.step4.otherFactor}
              onChange={(v) => updatePayload('step4', (p) => ({ ...p, otherFactor: v }))}
            />
          </>
        )}

        {step === 5 && (
          <>
            <MultiSelectOptions
              options={YELLOW_HELP_OPTIONS}
              selected={payload.step5.helpfulOptions}
              tone="amber"
              onToggle={(opt) =>
                updatePayload('step5', (p) => ({
                  ...p,
                  helpfulOptions: toggleInList(p.helpfulOptions, opt),
                }))
              }
            />
            <TextAreaField
              label={`یادداشت کوتاه برای ${partnerName} (در صورت ارسال)`}
              value={payload.step5.noteForPartner}
              onChange={(v) => updatePayload('step5', (p) => ({ ...p, noteForPartner: v }))}
              rows={3}
            />
            <CheckRow
              label="عوامل بیرونی (گام ۴) هم به اشتراک گذاشته شوند — پیش‌فرض: خصوصی"
              checked={payload.step5.shareStressSummary}
              onChange={(v) => updatePayload('step5', (p) => ({ ...p, shareStressSummary: v }))}
            />

            {errorMsg && (
              <p className="text-xs text-[#8C202E] bg-[#F3E8E9] border border-[#DFC4C8] rounded-xl px-4 py-3">
                {errorMsg}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#E2DBD1]">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSavePrivate}
                className="min-h-[48px] rounded-xl border border-[#E2DBD1] bg-[#FAF7F2] text-sm font-medium text-[#24201E] hover:bg-[#EFE9E0] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>فقط برای خودم ذخیره کن</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleShare}
                className="min-h-[48px] rounded-xl bg-[#B88625] text-white text-sm font-medium hover:bg-[#9C701B] cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'در حال ارسال…' : `ارسال برای ${partnerName}`}</span>
              </button>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => (step > 1 ? setStep(step - 1) : onClose())}
          className="min-h-[44px] px-5 rounded-xl border border-[#E2DBD1] bg-white text-sm font-medium text-[#24201E] hover:bg-[#FAF7F2] flex items-center gap-2 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>{step > 1 ? 'مرحله قبل' : 'انصراف'}</span>
        </button>

        {step < 5 && (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="min-h-[44px] px-6 rounded-xl bg-[#B88625] text-white text-sm font-medium hover:bg-[#9C701B] flex items-center gap-2 cursor-pointer"
          >
            <span>مرحله بعد</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
