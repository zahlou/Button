import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  MessageSquare,
  PauseCircle,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PERSONA_LABELS, STATUS_LABELS } from '../data/constants';
import { formatJalaliDateTime } from '../lib/jalali';
import type {
  DirectAnswerStatus,
  DirectQuestion,
  MemberProfile,
  MutualSummaryData,
  PartnerResponseData,
  SharedReport,
  SharedReportStatus,
  ThreadMessage,
} from '../lib/types';
import { ResponseFlow } from './ResponseFlow';

interface ThreadViewProps {
  report: SharedReport;
  messages: ThreadMessage[];
  member: MemberProfile;
  onBack: () => void;
  onUpdateStatus: (reportId: string, status: SharedReportStatus) => Promise<void>;
  onSaveDraftResponse: (
    reportId: string,
    partnerResponse: PartnerResponseData,
    directQuestions: DirectQuestion[]
  ) => Promise<void>;
  onSubmitResponse: (
    reportId: string,
    partnerResponse: PartnerResponseData,
    directQuestions: DirectQuestion[]
  ) => Promise<void>;
  onAddMessage: (
    reportId: string,
    body: string,
    kind: ThreadMessage['kind']
  ) => Promise<void>;
  onSaveMutualSummary: (
    reportId: string,
    summary: MutualSummaryData
  ) => Promise<void>;
  onAcceptAgreement: (reportId: string, persona: 'zahra' | 'reza') => Promise<void>;
  onDeleteReport: (reportId: string) => Promise<void>;
}

const ANSWER_STATUS_FA: Record<DirectAnswerStatus, string> = {
  unanswered: 'بی‌پاسخ',
  yes: 'بله',
  no: 'خیر',
  partially: 'تا حدی',
  unsure: 'مطمئن نیستم / نمی‌دونم',
};

function SectionLines({ title, items }: { title: string; items: Record<string, unknown> }) {
  const entries = Object.entries(items).filter(([, v]) => {
    if (Array.isArray(v)) return v.length > 0;
    return typeof v === 'string' ? v.trim().length > 0 : typeof v === 'number';
  });
  if (entries.length === 0) return null;

  const keyLabels: Record<string, string> = {
    whatHappened: 'اتفاق',
    whatWasSaid: 'گفته یا رفتار',
    whenHappened: 'زمان',
    happenedBefore: 'سابقه قبلی',
    distressLevel: 'شدت ناراحتی',
    angerLevel: 'شدت عصبانیت',
    anxietyLevel: 'شدت اضطراب',
    emotions: 'احساس‌ها',
    whatHurtMost: 'بیشترین ناراحتی',
    interpretation: 'برداشت',
    thoughtAboutFeelings: 'فکر درباره‌ی احساس طرف مقابل',
    worstFearMeaning: 'بدترین ترس',
    wantPartnerToUnderstand: 'چیزی که می‌خوام بفهمی',
    whatNeedNowText: 'نیاز الان',
    knownForSure: 'اطلاعات قطعی',
    interpretations: 'تفسیرها',
    supportingEvidence: 'شواهد همسو',
    contradictingEvidence: 'شواهد متناقض',
    alternativeExplanation: 'توضیح جایگزین',
    adviceToFriend: 'توصیه به یک دوست',
    selectedNeeds: 'نیازهای انتخاب‌شده',
    customDuration: 'مدت زمان درخواستی',
    otherNeed: 'نیاز دیگر',
    trigger: 'عامل شروع اضطراب',
    whatAfraidOf: 'ترس اصلی',
    guessPartnerFeeling: 'حدس درباره‌ی احساس طرف مقابل',
    whatUnclear: 'موارد نامشخص',
    whatKnowForSure: 'آنچه واقعی می‌دونم',
    whatGuessing: 'آنچه حدس می‌زنم',
    missingInfo: 'اطلاعات ناقص',
    urges: 'میل اولیه',
  };

  return (
    <div className="space-y-2.5 pt-4 border-t border-[#E2DBD1]">
      <h4 className="text-sm font-semibold text-[#24201E]">{title}</h4>
      <div className="space-y-2">
        {entries.map(([k, v]) => (
          <div key={k} className="text-sm leading-relaxed">
            <span className="text-[#665D56]">{keyLabels[k] || k}: </span>
            <span className="text-[#24201E] whitespace-pre-line">
              {Array.isArray(v) ? v.join('، ') : String(v)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ThreadView({
  report,
  messages,
  member,
  onBack,
  onUpdateStatus,
  onSaveDraftResponse,
  onSubmitResponse,
  onAddMessage,
  onSaveMutualSummary,
  onAcceptAgreement,
  onDeleteReport,
}: ThreadViewProps) {
  const [responding, setResponding] = useState(false);
  const [msgText, setMsgText] = useState('');
  const [msgKind, setMsgKind] = useState<ThreadMessage['kind']>('followup');
  const [msgBusy, setMsgBusy] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  const isSender = report.senderUid === member.uid;
  const isRecipient =
    report.recipientPersona === member.persona || report.recipientUid === member.uid;

  const summary = report.hasMutualSummary
    ? (report.mutualSummary as MutualSummaryData)
    : null;

  if (responding) {
    return (
      <ResponseFlow
        report={report}
        onSaveDraftResponse={(pr, dq) => onSaveDraftResponse(report.id, pr, dq)}
        onSubmitResponse={async (pr, dq) => {
          await onSubmitResponse(report.id, pr, dq);
          setResponding(false);
        }}
        onCancel={() => setResponding(false)}
      />
    );
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    try {
      setMsgBusy(true);
      await onAddMessage(report.id, msgText.trim(), msgKind);
      if (msgKind === 'pause_note') {
        await onUpdateStatus(report.id, 'paused');
      }
      setMsgText('');
    } finally {
      setMsgBusy(false);
    }
  };

  const handleGenerateSummary = async () => {
    try {
      setAiBusy(true);
      setAiError('');
      const res = await fetch('/api/ai/mutual-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: report.title,
          reportType: report.reportType,
          senderPersona: report.senderPersona,
          incidentData: report.incidentData,
          directQuestions: report.directQuestions,
          partnerResponse: report.partnerResponse,
          messages: messages.map((m) => ({
            senderPersona: m.senderPersona,
            body: m.body,
            kind: m.kind,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'ساخت خلاصه‌ی درک متقابل با خطا روبه‌رو شد.');
        return;
      }
      await onSaveMutualSummary(report.id, data as MutualSummaryData);
    } catch {
      setAiError('اتصال به سرویس خلاصه‌سازی برقرار نشد.');
    } finally {
      setAiBusy(false);
    }
  };

  const inc = report.incidentData as Record<string, unknown>;
  const pr = report.partnerResponse;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-gentle">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="text-sm text-[#665D56] hover:text-[#24201E] flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>بازگشت</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void onUpdateStatus(report.id, 'paused')}
            className="min-h-[38px] px-3.5 rounded-xl border border-[#E2DBD1] bg-white text-xs text-[#24201E] hover:bg-[#FAF7F2] flex items-center gap-1.5 cursor-pointer"
          >
            <PauseCircle className="w-3.5 h-3.5 text-[#9C701B]" />
            <span>نیاز به زمان / مکث</span>
          </button>
          <button
            type="button"
            onClick={() => void onUpdateStatus(report.id, 'resolved')}
            className="min-h-[38px] px-3.5 rounded-xl border border-[#E2DBD1] bg-white text-xs text-[#24201E] hover:bg-[#FAF7F2] flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 text-[#6E1F2A]" />
            <span>علامت‌گذاری حل‌شده</span>
          </button>
          {isSender && (
            <button
              type="button"
              onClick={() => {
                void onDeleteReport(report.id);
              }}
              className="min-h-[38px] px-3 rounded-xl border border-[#E2DBD1] bg-white text-xs text-[#8C202E] hover:bg-[#F3E8E9] cursor-pointer"
              aria-label="حذف گزارش"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Report Header */}
      <div className="bg-white rounded-2xl border border-[#E2DBD1] p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#665D56]">
          <span>
            {report.reportType === 'red' ? 'THE BUTTON' : 'ANXIETY'}
            <span className="mx-2">·</span>
            از {PERSONA_LABELS[report.senderPersona]} به {PERSONA_LABELS[report.recipientPersona]}
            <span className="mx-2">·</span>
            {formatJalaliDateTime(report.createdAt)}
          </span>
          <span className="font-medium text-[#6E1F2A]">{STATUS_LABELS[report.status]}</span>
        </div>

        <h1 className="text-2xl font-semibold text-[#24201E]">{report.title}</h1>

        <p className="text-xs text-[#665D56]">
          {report.openedByRecipient
            ? 'باز شده توسط گیرنده (خواندن به‌معنی موافقت نیست)'
            : 'هنوز باز نشده · هیچ فشاری برای پاسخ فوری نیست'}
        </p>

        {/* Original Shared Content */}
        {report.reportType === 'red' ? (
          <div className="space-y-1">
            {Boolean(inc.facts) && typeof inc.facts === 'object' && (
              <SectionLines title="روایت اتفاق" items={inc.facts as Record<string, unknown>} />
            )}
            {Boolean(inc.emotions) && typeof inc.emotions === 'object' && (
              <SectionLines title="شدت و نام احساسات" items={inc.emotions as Record<string, unknown>} />
            )}
            {typeof inc.emotionalDump === 'string' && inc.emotionalDump && (
              <div className="space-y-1.5 pt-4 border-t border-[#E2DBD1]">
                <h4 className="text-sm font-semibold text-[#24201E]">تخلیه احساسی (با اجازه‌ی فرستنده)</h4>
                <p className="text-sm text-[#24201E] whitespace-pre-line leading-relaxed">
                  {inc.emotionalDump}
                </p>
              </div>
            )}
            {Boolean(inc.underneath) && typeof inc.underneath === 'object' && (
              <SectionLines title="آنچه پشت واکنش بود" items={inc.underneath as Record<string, unknown>} />
            )}
            {typeof inc.stressSummary === 'string' && inc.stressSummary && (
              <div className="space-y-1.5 pt-4 border-t border-[#E2DBD1]">
                <h4 className="text-sm font-semibold text-[#24201E]">فشارهای بیرونی (با اجازه‌ی فرستنده)</h4>
                <p className="text-sm text-[#24201E] whitespace-pre-line leading-relaxed">
                  {inc.stressSummary}
                </p>
              </div>
            )}
            {Boolean(inc.realityCheck) && typeof inc.realityCheck === 'object' && (
              <SectionLines title="واقعیت در برابر برداشت" items={inc.realityCheck as Record<string, unknown>} />
            )}
            {Boolean(inc.urges) && typeof inc.urges === 'object' && (
              <SectionLines title="میل اولیه" items={inc.urges as Record<string, unknown>} />
            )}
            {Boolean(inc.needs) && typeof inc.needs === 'object' && (
              <SectionLines title="نیازهای فعلی" items={inc.needs as Record<string, unknown>} />
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {Boolean(inc.trigger) && typeof inc.trigger === 'object' && (
              <SectionLines title="چه چیزی اضطراب را فعال کرد" items={inc.trigger as Record<string, unknown>} />
            )}
            {typeof inc.anxietyLevel === 'number' && (
              <p className="text-sm pt-4 border-t border-[#E2DBD1] tabular-nums">
                <span className="text-[#665D56]">شدت اضطراب: </span>
                <span className="font-semibold text-[#9C701B]">
                  {inc.anxietyLevel.toLocaleString('fa-IR')} / ۱۰
                </span>
              </p>
            )}
            {Boolean(inc.factsVsAssumptions) && typeof inc.factsVsAssumptions === 'object' && (
              <SectionLines
                title="واقعیت‌ها در برابر حدس‌ها"
                items={inc.factsVsAssumptions as Record<string, unknown>}
              />
            )}
            {Array.isArray(inc.helpfulOptions) && inc.helpfulOptions.length > 0 && (
              <div className="pt-4 border-t border-[#E2DBD1] text-sm">
                <span className="text-[#665D56]">چه چیزی الان کمک می‌کنه: </span>
                <span>{inc.helpfulOptions.join('، ')}</span>
              </div>
            )}
            {typeof inc.noteForPartner === 'string' && inc.noteForPartner && (
              <div className="pt-4 border-t border-[#E2DBD1] text-sm">
                <span className="text-[#665D56]">یادداشت: </span>
                <p className="text-[#24201E] whitespace-pre-line mt-1">{inc.noteForPartner}</p>
              </div>
            )}
          </div>
        )}

        {/* Direct Questions */}
        {report.directQuestions.length > 0 && (
          <div className="pt-5 border-t border-[#E2DBD1] space-y-3">
            <h3 className="text-sm font-semibold text-[#24201E]">سؤال‌های مستقیم فرستنده</h3>
            {report.directQuestions.map((q, idx) => (
              <div key={q.id} className="rounded-xl bg-[#FAF7F2] border border-[#E2DBD1] p-4 space-y-1.5">
                <p className="text-sm font-medium text-[#24201E]">
                  {(idx + 1).toLocaleString('fa-IR')}. {q.question}
                </p>
                <p className="text-xs text-[#6E1F2A]">
                  پاسخ: {ANSWER_STATUS_FA[q.answerStatus] || 'بی‌پاسخ'}
                </p>
                {q.answerText && (
                  <p className="text-sm text-[#24201E] whitespace-pre-line leading-relaxed pt-1">
                    {q.answerText}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Recipient CTA */}
        {isRecipient && report.responseDraftStatus !== 'submitted' && (
          <div className="pt-4 border-t border-[#E2DBD1]">
            <button
              type="button"
              onClick={() => setResponding(true)}
              className="w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] cursor-pointer"
            >
              {report.responseDraftStatus === 'in_progress'
                ? 'ادامه‌ی نوشتن پاسخ ساختاریافته'
                : 'شروع پاسخ ساختاریافته'}
            </button>
          </div>
        )}
      </div>

      {/* Submitted Partner Response */}
      {report.responseDraftStatus === 'submitted' && (
        <div className="bg-white rounded-2xl border border-[#E2DBD1] p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#24201E]">
              پاسخ {PERSONA_LABELS[report.recipientPersona]}
            </h2>
            {isRecipient && (
              <button
                type="button"
                onClick={() => setResponding(true)}
                className="text-xs text-[#6E1F2A] hover:underline cursor-pointer"
              >
                ویرایش پاسخ
              </button>
            )}
          </div>

          {pr.understanding && (
            <SectionLines
              title="۱. چیزی که از احساس طرف مقابل فهمیدم"
              items={pr.understanding as unknown as Record<string, unknown>}
            />
          )}
          {pr.factual && (
            <SectionLines
              title="۲. روایت من از اتفاق"
              items={pr.factual as unknown as Record<string, unknown>}
            />
          )}
          {pr.accountability && (
            <SectionLines
              title="۳. سهم و مسئولیت من"
              items={pr.accountability as unknown as Record<string, unknown>}
            />
          )}
          {pr.shareStressWithSender && pr.sharedStressSummary && (
            <div className="pt-4 border-t border-[#E2DBD1] space-y-1">
              <h4 className="text-sm font-semibold text-[#24201E]">۴. فشارهای بیرونی من</h4>
              <p className="text-sm whitespace-pre-line">{pr.sharedStressSummary}</p>
            </div>
          )}
          {pr.needsAndLimits && (
            <SectionLines
              title="۵. نیازها و محدودیت‌های من"
              items={pr.needsAndLimits as unknown as Record<string, unknown>}
            />
          )}
          {pr.nextStepProposal && (
            <div className="pt-4 border-t border-[#E2DBD1] text-sm space-y-1">
              <h4 className="font-semibold">پیشنهادم برای ادامه</h4>
              <p className="whitespace-pre-line">{pr.nextStepProposal}</p>
            </div>
          )}
          {pr.finalMessage && (
            <div className="pt-4 border-t border-[#E2DBD1] text-sm space-y-1">
              <h4 className="font-semibold">پیام نهایی</h4>
              <p className="whitespace-pre-line leading-relaxed">{pr.finalMessage}</p>
            </div>
          )}
          {pr.anxietyResponse && (
            <SectionLines
              title="پاسخ به گزارش اضطراب"
              items={pr.anxietyResponse as unknown as Record<string, unknown>}
            />
          )}
        </div>
      )}

      {/* Mutual Understanding Summary (AI) */}
      <div className="bg-white rounded-2xl border border-[#E2DBD1] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#24201E]">خلاصه‌ی درک متقابل ما</h2>
            <p className="text-xs text-[#665D56]">
              Mutual Understanding Summary · نه حکم است، نه قضاوت؛ فقط تصویر روشنِ دو تجربه.
            </p>
          </div>
          <button
            type="button"
            disabled={aiBusy || report.responseDraftStatus !== 'submitted'}
            onClick={() => void handleGenerateSummary()}
            className="min-h-[42px] px-4 rounded-xl bg-[#6E1F2A] text-white text-xs font-medium hover:bg-[#571720] disabled:opacity-45 cursor-pointer flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {aiBusy
                ? 'در حال تنظیم خلاصه…'
                : summary
                ? 'به‌روزرسانی خلاصه'
                : 'ساخت خلاصه‌ی درک متقابل'}
            </span>
          </button>
        </div>

        {report.responseDraftStatus !== 'submitted' && (
          <p className="text-xs text-[#665D56]">
            پس از ثبت پاسخ توسط {PERSONA_LABELS[report.recipientPersona]}، می‌تونید خلاصه‌ی درک
            متقابل رو بسازید.
          </p>
        )}

        {aiError && (
          <p className="text-xs text-[#8C202E] bg-[#F3E8E9] border border-[#DFC4C8] rounded-xl px-4 py-3">
            {aiError}
          </p>
        )}

        {summary && (
          <div className="space-y-6 pt-2">
            {/* A */}
            <div className="space-y-2 border-t border-[#E2DBD1] pt-4">
              <h3 className="text-sm font-semibold text-[#24201E]">الف. روایت مشترک اتفاق</h3>
              <p className="text-xs text-[#665D56]">اتفاقات قابل مشاهده‌ی مورد توافق:</p>
              <ul className="list-disc pr-5 text-sm space-y-1">
                {summary.sharedAccount.agreedFacts.map((i, idx) => (
                  <li key={idx}>{i}</li>
                ))}
              </ul>
              {summary.sharedAccount.disputedDetails.length > 0 && (
                <>
                  <p className="text-xs text-[#665D56] pt-2">جزئیات مورد اختلاف:</p>
                  <ul className="list-disc pr-5 text-sm space-y-1">
                    {summary.sharedAccount.disputedDetails.map((i, idx) => (
                      <li key={idx}>{i}</li>
                    ))}
                  </ul>
                </>
              )}
              {summary.sharedAccount.unclearInfo.length > 0 && (
                <>
                  <p className="text-xs text-[#665D56] pt-2">اطلاعات نامشخص:</p>
                  <ul className="list-disc pr-5 text-sm space-y-1">
                    {summary.sharedAccount.unclearInfo.map((i, idx) => (
                      <li key={idx}>{i}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            {/* B */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#E2DBD1] pt-4">
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E2DBD1] p-4 space-y-2 text-sm">
                <h3 className="font-semibold text-[#6E1F2A]">ب. تجربه‌ی زهرا</h3>
                <p><span className="text-[#665D56]">احساسات:</span> {summary.zahraPerspective.feelings}</p>
                <p><span className="text-[#665D56]">برداشت:</span> {summary.zahraPerspective.interpretations}</p>
                <p><span className="text-[#665D56]">ترس‌ها:</span> {summary.zahraPerspective.fears}</p>
                <p><span className="text-[#665D56]">نیازها:</span> {summary.zahraPerspective.needs}</p>
                <p><span className="text-[#665D56]">می‌خواست رضا بفهمد:</span> {summary.zahraPerspective.wantsPartnerToUnderstand}</p>
              </div>
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E2DBD1] p-4 space-y-2 text-sm">
                <h3 className="font-semibold text-[#9C701B]">تجربه‌ی رضا</h3>
                <p><span className="text-[#665D56]">احساسات:</span> {summary.rezaPerspective.feelings}</p>
                <p><span className="text-[#665D56]">برداشت:</span> {summary.rezaPerspective.interpretations}</p>
                <p><span className="text-[#665D56]">ترس‌ها:</span> {summary.rezaPerspective.fears}</p>
                <p><span className="text-[#665D56]">نیازها:</span> {summary.rezaPerspective.needs}</p>
                <p><span className="text-[#665D56]">می‌خواست زهرا بفهمد:</span> {summary.rezaPerspective.wantsPartnerToUnderstand}</p>
              </div>
            </div>

            {/* C & D */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#E2DBD1] pt-4 text-sm">
              <div className="space-y-2">
                <h3 className="font-semibold">ج. نقاط درک متقابل</h3>
                <ul className="list-disc pr-5 space-y-1">
                  {summary.mutualUnderstandingPoints.map((i, idx) => (
                    <li key={idx}>{i}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold">د. اختلاف‌های باقی‌مانده</h3>
                <ul className="list-disc pr-5 space-y-1">
                  {summary.remainingDisagreements.map((i, idx) => (
                    <li key={idx}>{i}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* E & F */}
            <div className="space-y-3 border-t border-[#E2DBD1] pt-4 text-sm">
              <h3 className="font-semibold">ه. مسئولیت‌پذیری مستقل هر نفر</h3>
              <p><span className="text-[#665D56]">زهرا:</span> {summary.zahraAccountability}</p>
              <p><span className="text-[#665D56]">رضا:</span> {summary.rezaAccountability}</p>
              <h3 className="font-semibold pt-2">و. وضعیت سازگاری نیازها</h3>
              <p>{summary.needsCompatibility}</p>
            </div>

            {/* G */}
            <div className="rounded-xl bg-[#FAF7F2] border border-[#E2DBD1] p-5 space-y-3 text-sm">
              <h3 className="font-semibold">ز. توافق عملی پیشنهادی</h3>
              <p className="leading-relaxed">{summary.proposedAgreement}</p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2DBD1] text-xs">
                <span className="text-[#665D56]">
                  تأیید زهرا: {report.agreementZahraAccepted ? 'بله' : 'هنوز نه'}
                  <span className="mx-2">·</span>
                  تأیید رضا: {report.agreementRezaAccepted ? 'بله' : 'هنوز نه'}
                </span>
                <button
                  type="button"
                  onClick={() => void onAcceptAgreement(report.id, member.persona)}
                  className="min-h-[38px] px-4 rounded-xl bg-[#6E1F2A] text-white font-medium cursor-pointer"
                >
                  {(member.persona === 'zahra' && report.agreementZahraAccepted) ||
                  (member.persona === 'reza' && report.agreementRezaAccepted)
                    ? 'تأیید شده توسط تو'
                    : 'تأیید توافق'}
                </button>
              </div>
            </div>

            {/* H */}
            {summary.openItems.length > 0 && (
              <div className="space-y-2 border-t border-[#E2DBD1] pt-4 text-sm">
                <h3 className="font-semibold">ح. موارد باز</h3>
                {summary.openItems.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-3 py-1.5 border-b border-[#EFE9E0] last:border-b-0">
                    <span>{item.topic}</span>
                    <span className="text-xs text-[#665D56] whitespace-nowrap">{item.status}</span>
                  </div>
                ))}
              </div>
            )}

            {/* I */}
            <div className="space-y-2 border-t border-[#E2DBD1] pt-4 text-sm leading-relaxed">
              <h3 className="font-semibold">ط. خلاصه نهایی</h3>
              <p><span className="text-[#665D56]">اتفاقی که افتاد:</span> {summary.finalNarrative.whatHappened}</p>
              <p><span className="text-[#665D56]">زهرا چه تجربه‌ای داشت؟</span> {summary.finalNarrative.zahraExperience}</p>
              <p><span className="text-[#665D56]">رضا چه تجربه‌ای داشت؟</span> {summary.finalNarrative.rezaExperience}</p>
              <p><span className="text-[#665D56]">نقاط درک مشترک:</span> {summary.finalNarrative.sharedPoints}</p>
              <p><span className="text-[#665D56]">اختلاف‌های باقی‌مانده:</span> {summary.finalNarrative.differences}</p>
              <p><span className="text-[#665D56]">نیازهای هر کدام:</span> {summary.finalNarrative.eachNeeds}</p>
              <p><span className="text-[#665D56]">توافق دفعات بعد:</span> {summary.finalNarrative.nextTimeAgreement}</p>
              <p><span className="text-[#665D56]">موضوعات هنوز باز:</span> {summary.finalNarrative.stillOpen}</p>
            </div>
          </div>
        )}
      </div>

      {/* Follow-up Thread Messages */}
      <div className="bg-white rounded-2xl border border-[#E2DBD1] p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#6E1F2A]" />
          <h2 className="text-lg font-semibold text-[#24201E]">پیام‌های تکمیلی و پیشنهاد اصلاح</h2>
        </div>

        <div className="space-y-3">
          {messages.length === 0 ? (
            <p className="text-xs text-[#665D56]">
              هنوز پیام تکمیلی در این گفت‌وگو ثبت نشده است.
            </p>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl p-4 border text-sm space-y-1.5 ${
                  m.senderUid === member.uid
                    ? 'bg-[#F3E8E9]/60 border-[#DFC4C8]'
                    : 'bg-[#FAF7F2] border-[#E2DBD1]'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-[#665D56]">
                  <span className="font-medium text-[#24201E]">
                    {PERSONA_LABELS[m.senderPersona]}
                    {m.kind === 'pause_note' && ' · یادداشت مکث'}
                    {m.kind === 'correction_suggestion' && ' · پیشنهاد اصلاح خلاصه'}
                  </span>
                  <span>{formatJalaliDateTime(m.createdAt)}</span>
                </div>
                <p className="text-[#24201E] whitespace-pre-line leading-relaxed">{m.body}</p>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSendMessage} className="space-y-3 pt-3 border-t border-[#E2DBD1]">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: 'followup', label: 'پیام تکمیلی' },
                { value: 'correction_suggestion', label: 'پیشنهاد اصلاح خلاصه' },
                { value: 'pause_note', label: 'درخواست مکث امن' },
              ] as { value: ThreadMessage['kind']; label: string }[]
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMsgKind(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${
                  msgKind === opt.value
                    ? 'bg-[#6E1F2A] text-white border-[#6E1F2A]'
                    : 'bg-white text-[#665D56] border-[#E2DBD1]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={msgText}
              maxLength={4000}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="پیامت را بدون عجله بنویس…"
              className="flex-1 min-h-[44px] rounded-xl bg-white border border-[#E2DBD1] px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#6E1F2A]/20 focus:border-[#6E1F2A]"
            />
            <button
              type="submit"
              disabled={msgBusy || !msgText.trim()}
              className="min-h-[44px] px-5 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>ارسال</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
