import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, Send } from 'lucide-react';
import { ANXIETY_RESPONSE_OPTIONS, RESPONDER_FEELINGS } from '../data/constants';
import type {
  DirectAnswerStatus,
  DirectQuestion,
  PartnerResponseData,
  SharedReport,
} from '../lib/types';
import {
  CheckRow,
  IntensitySlider,
  MultiSelectOptions,
  SingleSelectRow,
  TextAreaField,
} from './FormPrimitives';

interface ResponseFlowProps {
  report: SharedReport;
  onSaveDraftResponse: (
    partnerResponse: PartnerResponseData,
    directQuestions: DirectQuestion[]
  ) => Promise<void>;
  onSubmitResponse: (
    partnerResponse: PartnerResponseData,
    directQuestions: DirectQuestion[]
  ) => Promise<void>;
  onCancel: () => void;
}

const RED_STEPS = [
  'واکنش احساسی من (خصوصی)',
  'چی از حرفش فهمیدم؟',
  'روایت و نگاه واقعی من',
  'سهم و مسئولیت‌پذیری من',
  'فشارهای بیرونی من',
  'نیازها و محدودیت‌های من',
  'پاسخ به سؤال‌های مستقیم',
  'بازبینی و ارسال پاسخ نهایی',
];

const ANSWER_STATUS_OPTIONS: { value: DirectAnswerStatus; label: string }[] = [
  { value: 'yes', label: 'بله' },
  { value: 'no', label: 'خیر' },
  { value: 'partially', label: 'تا حدی' },
  { value: 'unsure', label: 'مطمئن نیستم / نمی‌دونم' },
];

export function ResponseFlow({
  report,
  onSaveDraftResponse,
  onSubmitResponse,
  onCancel,
}: ResponseFlowProps) {
  const isRed = report.reportType === 'red';
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [aiReminders, setAiReminders] = useState<Record<string, string>>({});
  const [checkingQ, setCheckingQ] = useState<string | null>(null);

  // Red fields (private reaction stays in local state and is NEVER sent to shared doc)
  const [privateReaction, setPrivateReaction] = useState({
    firstReaction: '',
    impactfulPart: '',
    feelings: [] as string[],
    otherFeeling: '',
    distressLevel: 5,
    angerLevel: 3,
  });

  const [understanding, setUnderstanding] = useState({
    whatHappened: report.partnerResponse.understanding?.whatHappened || '',
    whyPartnerUpset: report.partnerResponse.understanding?.whyPartnerUpset || '',
    partnerInterpretation: report.partnerResponse.understanding?.partnerInterpretation || '',
    partnerNeed: report.partnerResponse.understanding?.partnerNeed || '',
    whatPartnerWantsKnown: report.partnerResponse.understanding?.whatPartnerWantsKnown || '',
  });

  const [factual, setFactual] = useState({
    myPerspective: report.partnerResponse.factual?.myPerspective || '',
    intention: report.partnerResponse.factual?.intention || '',
    unknownPart: report.partnerResponse.factual?.unknownPart || '',
    agreeWith: report.partnerResponse.factual?.agreeWith || '',
    disagreeWith: report.partnerResponse.factual?.disagreeWith || '',
    alternativeExplanation: report.partnerResponse.factual?.alternativeExplanation || '',
  });

  const [accountability, setAccountability] = useState({
    myPart: report.partnerResponse.accountability?.myPart || '',
    unnoticedImpact: report.partnerResponse.accountability?.unnoticedImpact || '',
    canUnderstandImpact: report.partnerResponse.accountability?.canUnderstandImpact || '',
    doDifferentlyNextTime: report.partnerResponse.accountability?.doDifferentlyNextTime || '',
    anythingToApologize: report.partnerResponse.accountability?.anythingToApologize || '',
  });

  const [privateStressNote, setPrivateStressNote] = useState('');
  const [shareStressWithSender, setShareStressWithSender] = useState(
    report.partnerResponse.shareStressWithSender || false
  );

  const [needsAndLimits, setNeedsAndLimits] = useState({
    whatINeed: report.partnerResponse.needsAndLimits?.whatINeed || '',
    whatWasHard: report.partnerResponse.needsAndLimits?.whatWasHard || '',
    needType: report.partnerResponse.needsAndLimits?.needType || '',
    cannotOfferNow: report.partnerResponse.needsAndLimits?.cannotOfferNow || '',
    requestFromPartner: report.partnerResponse.needsAndLimits?.requestFromPartner || '',
  });

  const [nextStepProposal, setNextStepProposal] = useState(
    report.partnerResponse.nextStepProposal || ''
  );
  const [finalMessage, setFinalMessage] = useState(
    report.partnerResponse.finalMessage || ''
  );

  const [questions, setQuestions] = useState<DirectQuestion[]>(
    report.directQuestions.map((q) => ({ ...q }))
  );

  // Yellow fields
  const [anxietyResp, setAnxietyResp] = useState({
    whatTriggered: report.partnerResponse.anxietyResponse?.whatTriggered || '',
    understandAmbiguity: report.partnerResponse.anxietyResponse?.understandAmbiguity || '',
    whatPartnerMayNotKnow: report.partnerResponse.anxietyResponse?.whatPartnerMayNotKnow || '',
    myReality: report.partnerResponse.anxietyResponse?.myReality || '',
    interpretationAccuracy: (report.partnerResponse.anxietyResponse?.interpretationAccuracy ||
      '') as 'accurate' | 'partially' | 'inaccurate' | '',
    canHonestyReassure: report.partnerResponse.anxietyResponse?.canHonestyReassure || '',
    cannotPromise: report.partnerResponse.anxietyResponse?.cannotPromise || '',
    myNeed: report.partnerResponse.anxietyResponse?.myNeed || '',
    preventFutureMisunderstanding:
      report.partnerResponse.anxietyResponse?.preventFutureMisunderstanding || '',
    selectedOption: report.partnerResponse.anxietyResponse?.selectedOption || '',
    closingMessage: report.partnerResponse.anxietyResponse?.closingMessage || '',
  });

  const buildSharedResponsePayload = (): PartnerResponseData => {
    if (!isRed) {
      return { anxietyResponse: anxietyResp };
    }
    return {
      understanding,
      factual,
      accountability,
      shareStressWithSender,
      sharedStressSummary: shareStressWithSender ? privateStressNote : '',
      needsAndLimits,
      nextStepProposal,
      finalMessage,
    };
  };

  const handleCheckDirectAnswer = async (q: DirectQuestion) => {
    if (!q.answerText.trim()) return;
    try {
      setCheckingQ(q.id);
      const res = await fetch('/api/ai/check-direct-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q.question,
          answerStatus: q.answerStatus,
          answerText: q.answerText,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { isAnswering: boolean; gentleReminder: string };
      if (!data.isAnswering) {
        setAiReminders((prev) => ({
          ...prev,
          [q.id]:
            data.gentleReminder ||
            'این واکنش احساسی توئه، اما هنوز به سؤال اصلی جواب ندادی. می‌تونی هم احساست رو بیان کنی و هم به سؤال پاسخ بدی.',
        }));
      } else {
        setAiReminders((prev) => ({
          ...prev,
          [q.id]: 'پاسخ تو مستقیماً به سؤال اصلی پرداخته است.',
        }));
      }
    } catch {
      // Gentle check is optional; never block user from submitting.
    } finally {
      setCheckingQ(null);
    }
  };

  const handleSubmit = async () => {
    try {
      setBusy(true);
      setErrorMsg('');
      await onSubmitResponse(buildSharedResponsePayload(), questions);
    } catch {
      setErrorMsg('ارسال پاسخ انجام نشد. لطفاً دوباره امتحان کنید.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async () => {
    try {
      setBusy(true);
      setErrorMsg('');
      await onSaveDraftResponse(buildSharedResponsePayload(), questions);
      onCancel();
    } catch {
      setErrorMsg('ذخیره پیش‌نویس پاسخ انجام نشد.');
    } finally {
      setBusy(false);
    }
  };

  // Yellow short response flow
  if (!isRed) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-gentle">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onCancel}
            className="text-sm text-[#665D56] hover:text-[#24201E] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به گزارش</span>
          </button>
          <span className="font-wordmark text-xs text-[#9C701B]">ANXIETY RESPONSE</span>
        </div>

        <h1 className="text-2xl font-semibold text-[#24201E]">پاسخ آرام به گزارش اضطراب</h1>

        <div className="bg-white rounded-2xl border border-[#E5DAC1] p-6 sm:p-8 space-y-5">
          <TextAreaField
            label="به نظرت چه چیزی باعث اضطراب طرف مقابل شده؟"
            value={anxietyResp.whatTriggered}
            onChange={(v) => setAnxietyResp((p) => ({ ...p, whatTriggered: v }))}
            rows={2}
          />
          <TextAreaField
            label="آیا می‌تونی درک کنی چرا این موقعیت براش مبهم یا نگران‌کننده بوده؟"
            value={anxietyResp.understandAmbiguity}
            onChange={(v) => setAnxietyResp((p) => ({ ...p, understandAmbiguity: v }))}
            rows={2}
          />
          <TextAreaField
            label="چه چیزی ممکنه ندونه؟"
            value={anxietyResp.whatPartnerMayNotKnow}
            onChange={(v) => setAnxietyResp((p) => ({ ...p, whatPartnerMayNotKnow: v }))}
            rows={2}
          />
          <TextAreaField
            label="واقعیت ماجرا از دید تو چیه؟"
            value={anxietyResp.myReality}
            onChange={(v) => setAnxietyResp((p) => ({ ...p, myReality: v }))}
            rows={3}
          />
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#24201E]">
              برداشتش رو چطور می‌بینی؟
            </span>
            <SingleSelectRow
              tone="amber"
              value={anxietyResp.interpretationAccuracy}
              onChange={(v) =>
                setAnxietyResp((p) => ({
                  ...p,
                  interpretationAccuracy: v as 'accurate' | 'partially' | 'inaccurate',
                }))
              }
              options={[
                { value: 'accurate', label: 'درست' },
                { value: 'partially', label: 'تا حدی درست' },
                { value: 'inaccurate', label: 'نادرست' },
              ]}
            />
          </div>
          <TextAreaField
            label="درباره‌ی چه چیزی می‌تونی صادقانه بهش اطمینان بدی؟"
            value={anxietyResp.canHonestyReassure}
            onChange={(v) => setAnxietyResp((p) => ({ ...p, canHonestyReassure: v }))}
            rows={2}
          />
          <TextAreaField
            label="درباره‌ی چه چیزی نمی‌تونی قول قطعی بدی؟"
            value={anxietyResp.cannotPromise}
            onChange={(v) => setAnxietyResp((p) => ({ ...p, cannotPromise: v }))}
            rows={2}
          />
          <TextAreaField
            label="خودت در این موقعیت به چی نیاز داری؟"
            value={anxietyResp.myNeed}
            onChange={(v) => setAnxietyResp((p) => ({ ...p, myNeed: v }))}
            rows={2}
          />
          <TextAreaField
            label="برای جلوگیری از سوءتفاهم مشابه در آینده چه کاری می‌شه کرد؟"
            value={anxietyResp.preventFutureMisunderstanding}
            onChange={(v) =>
              setAnxietyResp((p) => ({ ...p, preventFutureMisunderstanding: v }))
            }
            rows={2}
          />
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#24201E]">وضعیت پاسخ الان تو</span>
            <SingleSelectRow
              tone="amber"
              value={anxietyResp.selectedOption}
              onChange={(v) => setAnxietyResp((p) => ({ ...p, selectedOption: v }))}
              options={ANXIETY_RESPONSE_OPTIONS.map((o) => ({ value: o, label: o }))}
            />
          </div>
          <TextAreaField
            label="چیزی که دوست دارم بدونی…"
            value={anxietyResp.closingMessage}
            onChange={(v) => setAnxietyResp((p) => ({ ...p, closingMessage: v }))}
            rows={4}
          />

          {errorMsg && (
            <p className="text-xs text-[#8C202E] bg-[#F3E8E9] rounded-xl px-4 py-3">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-[#E2DBD1]">
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveDraft}
              className="flex-1 min-h-[46px] rounded-xl border border-[#E2DBD1] bg-[#FAF7F2] text-sm font-medium text-[#24201E] cursor-pointer"
            >
              ذخیره‌ی موقت
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSubmit}
              className="flex-1 min-h-[46px] rounded-xl bg-[#B88625] text-white text-sm font-medium hover:bg-[#9C701B] cursor-pointer flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{busy ? 'در حال ارسال…' : 'ارسال پاسخ'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Red 8-step structured response flow
  const progressPct = Math.round((step / 8) * 100);
  const toggleFeeling = (f: string) =>
    setPrivateReaction((p) => ({
      ...p,
      feelings: p.feelings.includes(f) ? p.feelings.filter((i) => i !== f) : [...p.feelings, f],
    }));

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-gentle">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onCancel}
            className="text-sm text-[#665D56] hover:text-[#24201E] flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>بازگشت به گزارش</span>
          </button>
          <span className="text-xs text-[#665D56] tabular-nums">
            گام {step.toLocaleString('fa-IR')} از ۸
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#E6DED3] overflow-hidden">
          <div
            className="h-full bg-[#6E1F2A] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <h1 className="text-2xl font-semibold text-[#24201E]">{RED_STEPS[step - 1]}</h1>
      </div>

      <div className="bg-white rounded-2xl border border-[#E2DBD1] p-6 sm:p-8 space-y-6">
        {step === 1 && (
          <>
            <div className="flex items-start gap-3 bg-[#FAF7F2] border border-[#E2DBD1] rounded-xl p-4 text-xs text-[#665D56] leading-relaxed">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#6E1F2A]" />
              <span>
                این بخش فقط برای آماده‌سازی توست و با ارسال پاسخ، برای طرف مقابل فرستاده
                نمی‌شود.
              </span>
            </div>
            <TextAreaField
              label="اولین واکنشت به خوندن این گزارش چی بود؟"
              value={privateReaction.firstReaction}
              onChange={(v) => setPrivateReaction((p) => ({ ...p, firstReaction: v }))}
              rows={3}
            />
            <TextAreaField
              label="کدوم قسمت بیشتر روی تو تأثیر گذاشت؟"
              value={privateReaction.impactfulPart}
              onChange={(v) => setPrivateReaction((p) => ({ ...p, impactfulPart: v }))}
              rows={2}
            />
            <MultiSelectOptions
              options={RESPONDER_FEELINGS}
              selected={privateReaction.feelings}
              onToggle={toggleFeeling}
            />
            <IntensitySlider
              label="شدت ناراحتی الان من"
              value={privateReaction.distressLevel}
              onChange={(v) => setPrivateReaction((p) => ({ ...p, distressLevel: v }))}
            />
            <IntensitySlider
              label="شدت عصبانیت الان من"
              value={privateReaction.angerLevel}
              onChange={(v) => setPrivateReaction((p) => ({ ...p, angerLevel: v }))}
            />
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              هدف این بخش نشان دادنِ درک است، نه موافقت خودکار با تمام برداشت‌ها.
            </p>
            <TextAreaField
              label="به نظرت چه اتفاقی افتاده؟"
              value={understanding.whatHappened}
              onChange={(v) => setUnderstanding((p) => ({ ...p, whatHappened: v }))}
            />
            <TextAreaField
              label="طرف مقابل از چه چیزی ناراحت شده؟"
              value={understanding.whyPartnerUpset}
              onChange={(v) => setUnderstanding((p) => ({ ...p, whyPartnerUpset: v }))}
            />
            <TextAreaField
              label="فکر می‌کنی چه برداشتی از رفتار تو کرده؟"
              value={understanding.partnerInterpretation}
              onChange={(v) => setUnderstanding((p) => ({ ...p, partnerInterpretation: v }))}
            />
            <TextAreaField
              label="به چه چیزی نیاز داره؟"
              value={understanding.partnerNeed}
              onChange={(v) => setUnderstanding((p) => ({ ...p, partnerNeed: v }))}
              rows={2}
            />
            <TextAreaField
              label="فکر می‌کنی دوست داره چه چیزی رو درباره‌ی خودش بفهمی؟"
              value={understanding.whatPartnerWantsKnown}
              onChange={(v) => setUnderstanding((p) => ({ ...p, whatPartnerWantsKnown: v }))}
              rows={2}
            />
          </>
        )}

        {step === 3 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              اینجا می‌تونی با آرامش و روشنی مخالفت یا دیدگاه متفاوت خودت رو بیان کنی.
            </p>
            <TextAreaField
              label="از دید تو دقیقاً چه اتفاقی افتاد؟"
              value={factual.myPerspective}
              onChange={(v) => setFactual((p) => ({ ...p, myPerspective: v }))}
            />
            <TextAreaField
              label="قصد و نیتت چی بود؟"
              value={factual.intention}
              onChange={(v) => setFactual((p) => ({ ...p, intention: v }))}
              rows={2}
            />
            <TextAreaField
              label="آیا بخشی از ماجرا وجود داره که طرف مقابل ازش خبر نداره؟"
              value={factual.unknownPart}
              onChange={(v) => setFactual((p) => ({ ...p, unknownPart: v }))}
              rows={2}
            />
            <TextAreaField
              label="با کدوم بخش از برداشت طرف مقابل موافقی؟"
              value={factual.agreeWith}
              onChange={(v) => setFactual((p) => ({ ...p, agreeWith: v }))}
              rows={2}
            />
            <TextAreaField
              label="با کدوم بخش موافق نیستی؟"
              value={factual.disagreeWith}
              onChange={(v) => setFactual((p) => ({ ...p, disagreeWith: v }))}
              rows={2}
            />
            <TextAreaField
              label="آیا توضیح جایگزینی وجود داره؟"
              value={factual.alternativeExplanation}
              onChange={(v) => setFactual((p) => ({ ...p, alternativeExplanation: v }))}
              rows={2}
            />
          </>
        )}

        {step === 4 && (
          <>
            <p className="text-sm text-[#665D56] leading-relaxed">
              عذرخواهی اجباری نیست؛ فقط آنچه واقعاً می‌پذیری و می‌فهمی را بنویس.
            </p>
            <TextAreaField
              label="فکر می‌کنی چه سهمی در اتفاق داشتی؟"
              value={accountability.myPart}
              onChange={(v) => setAccountability((p) => ({ ...p, myPart: v }))}
            />
            <TextAreaField
              label="آیا رفتارت تأثیری روی طرف مقابل گذاشت که متوجهش نبودی؟"
              value={accountability.unnoticedImpact}
              onChange={(v) => setAccountability((p) => ({ ...p, unnoticedImpact: v }))}
              rows={2}
            />
            <TextAreaField
              label="حتی اگر قصدت چیز دیگری بوده، آیا می‌تونی تأثیر رفتارت رو درک کنی؟"
              value={accountability.canUnderstandImpact}
              onChange={(v) => setAccountability((p) => ({ ...p, canUnderstandImpact: v }))}
              rows={2}
            />
            <TextAreaField
              label="اگر دوباره چنین موقعیتی پیش بیاد، چه کاری رو متفاوت انجام می‌دی؟"
              value={accountability.doDifferentlyNextTime}
              onChange={(v) => setAccountability((p) => ({ ...p, doDifferentlyNextTime: v }))}
              rows={2}
            />
            <TextAreaField
              label="آیا چیزی هست که بابتش بخوای عذرخواهی کنی؟"
              value={accountability.anythingToApologize}
              onChange={(v) => setAccountability((p) => ({ ...p, anythingToApologize: v }))}
              rows={2}
            />
          </>
        )}

        {step === 5 && (
          <>
            <p className="text-xs text-[#8A7F76] ltr-inline text-right">My External Stress Load</p>
            <TextAreaField
              label="خواب، تغذیه، خستگی، فشار کاری/تحصیلی، مشکلات با همکاران یا بیماران، تنش خانوادگی یا دارویی که روی ظرفیت عاطفی تو اثر گذاشته:"
              value={privateStressNote}
              onChange={setPrivateStressNote}
              rows={5}
            />
            <CheckRow
              label="این خلاصه فشارهای بیرونی هم همراه پاسخ ارسال شود — پیش‌فرض: خصوصی"
              checked={shareStressWithSender}
              onChange={setShareStressWithSender}
            />
          </>
        )}

        {step === 6 && (
          <>
            <TextAreaField
              label="الان از طرف مقابل به چی نیاز داری؟"
              value={needsAndLimits.whatINeed}
              onChange={(v) => setNeedsAndLimits((p) => ({ ...p, whatINeed: v }))}
              rows={2}
            />
            <TextAreaField
              label="چه چیزی در رفتار یا واکنشش برات سخت بوده؟"
              value={needsAndLimits.whatWasHard}
              onChange={(v) => setNeedsAndLimits((p) => ({ ...p, whatWasHard: v }))}
              rows={2}
            />
            <TextAreaField
              label="چه چیزی رو واقعاً نمی‌تونی در حال حاضر ارائه بدی؟"
              value={needsAndLimits.cannotOfferNow}
              onChange={(v) => setNeedsAndLimits((p) => ({ ...p, cannotOfferNow: v }))}
              rows={2}
            />
            <TextAreaField
              label="چه درخواستی از طرف مقابل داری؟"
              value={needsAndLimits.requestFromPartner}
              onChange={(v) => setNeedsAndLimits((p) => ({ ...p, requestFromPartner: v }))}
              rows={2}
            />
          </>
        )}

        {step === 7 && (
          <div className="space-y-6">
            {questions.length === 0 ? (
              <p className="text-sm text-[#665D56]">
                فرستنده سؤال مستقیمی برای این گزارش ثبت نکرده است.
              </p>
            ) : (
              questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl bg-[#FAF7F2] border border-[#E2DBD1] p-5 space-y-4"
                >
                  <p className="text-sm font-semibold text-[#24201E] leading-relaxed">
                    سؤال {(idx + 1).toLocaleString('fa-IR')}: «{q.question}»
                  </p>
                  <SingleSelectRow
                    value={q.answerStatus}
                    onChange={(v) =>
                      setQuestions((prev) =>
                        prev.map((item) =>
                          item.id === q.id
                            ? { ...item, answerStatus: v as DirectAnswerStatus }
                            : item
                        )
                      )
                    }
                    options={ANSWER_STATUS_OPTIONS}
                  />
                  <TextAreaField
                    label="توضیح مستقیم تو درباره‌ی این سؤال"
                    value={q.answerText}
                    onChange={(v) =>
                      setQuestions((prev) =>
                        prev.map((item) =>
                          item.id === q.id ? { ...item, answerText: v } : item
                        )
                      )
                    }
                    rows={3}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={checkingQ === q.id || !q.answerText.trim()}
                      onClick={() => void handleCheckDirectAnswer(q)}
                      className="text-xs font-medium text-[#6E1F2A] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      {checkingQ === q.id
                        ? 'در حال بررسی ملایم…'
                        : 'بررسی اینکه واقعاً به سؤال اصلی جواب دادم؟'}
                    </button>
                  </div>
                  {aiReminders[q.id] && (
                    <p className="text-xs text-[#5E481B] bg-[#F8F0DC] border border-[#E4D1A1] rounded-lg px-3 py-2 leading-relaxed">
                      {aiReminders[q.id]}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {step === 8 && (
          <div className="space-y-5">
            <TextAreaField
              label="پیشنهادم برای ادامه"
              value={nextStepProposal}
              onChange={setNextStepProposal}
              rows={2}
            />
            <TextAreaField
              label="پیام نهایی من (قابل بازبینی و ویرایش قبل از ارسال)"
              value={finalMessage}
              onChange={setFinalMessage}
              rows={4}
            />

            <div className="rounded-xl bg-[#FAF7F2] border border-[#E2DBD1] p-4 space-y-2 text-xs text-[#665D56] leading-relaxed">
              <p className="font-medium text-[#24201E]">مرور بخش‌هایی که ارسال می‌شن:</p>
              <p>۱. چیزی که از احساس طرف مقابل فهمیدم</p>
              <p>۲. روایت من از اتفاق</p>
              <p>۳. سهم و مسئولیت من</p>
              <p>
                ۴. فشارهای بیرونی من ({shareStressWithSender ? 'به اشتراک گذاشته می‌شود' : 'خصوصی می‌ماند'})
              </p>
              <p>۵. نیازها و محدودیت‌های من</p>
              <p>۶. پاسخ به سؤال‌های مستقیم</p>
              <p>۷. پیشنهادم برای ادامه</p>
            </div>

            {errorMsg && (
              <p className="text-xs text-[#8C202E] bg-[#F3E8E9] rounded-xl px-4 py-3">
                {errorMsg}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveDraft}
                className="min-h-[48px] rounded-xl border border-[#E2DBD1] bg-[#FAF7F2] text-sm font-medium text-[#24201E] cursor-pointer"
              >
                ذخیره‌ی خصوصی قبل از ارسال
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleSubmit}
                className="min-h-[48px] rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] cursor-pointer flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{busy ? 'در حال ارسال…' : 'ارسال پاسخ نهایی'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => (step > 1 ? setStep(step - 1) : onCancel())}
          className="min-h-[44px] px-5 rounded-xl border border-[#E2DBD1] bg-white text-sm font-medium text-[#24201E] flex items-center gap-2 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>{step > 1 ? 'مرحله قبل' : 'انصراف'}</span>
        </button>

        {step < 8 && (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="min-h-[44px] px-6 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] flex items-center gap-2 cursor-pointer"
          >
            <span>مرحله بعد</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
