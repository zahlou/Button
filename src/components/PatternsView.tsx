import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { PATTERN_FEEDBACK_LABELS } from '../data/constants';
import type {
  CoupleSettings,
  MemberProfile,
  PatternFeedback,
  PatternRecord,
  SharedReport,
} from '../lib/types';

interface PatternsViewProps {
  patterns: PatternRecord[];
  member: MemberProfile;
  coupleSettings: CoupleSettings | null;
  sharedReports: SharedReport[];
  onSeedPreloaded: () => Promise<void>;
  onUpdateFeedback: (patternId: string, feedback: PatternFeedback) => Promise<void>;
  onTogglePatternConsent: (consent: boolean) => Promise<void>;
  onSaveAiPatterns: (generated: Omit<PatternRecord, 'id' | 'createdAt' | 'updatedAt'>[]) => Promise<void>;
}

const FEEDBACK_OPTIONS: PatternFeedback[] = [
  'looks_right',
  'partially_right',
  'disagree',
  'not_enough_info',
];

export function PatternsView({
  patterns,
  member,
  coupleSettings,
  sharedReports,
  onSeedPreloaded,
  onUpdateFeedback,
  onTogglePatternConsent,
  onSaveAiPatterns,
}: PatternsViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(patterns[0]?.id ?? null);
  const [seeding, setSeeding] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const myConsent =
    member.persona === 'zahra'
      ? coupleSettings?.aiPatternConsentZahra ?? false
      : coupleSettings?.aiPatternConsentReza ?? false;
  const bothConsented =
    Boolean(coupleSettings?.aiPatternConsentZahra) &&
    Boolean(coupleSettings?.aiPatternConsentReza);

  const handleSeed = async () => {
    try {
      setSeeding(true);
      await onSeedPreloaded();
    } finally {
      setSeeding(false);
    }
  };

  const handleAnalyze = async () => {
    try {
      setAnalyzing(true);
      setErrorMsg('');
      const res = await fetch('/api/ai/analyze-patterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bothConsented,
          sharedReports: sharedReports.map((r) => ({
            title: r.title,
            reportType: r.reportType,
            senderPersona: r.senderPersona,
            incidentData: r.incidentData,
            partnerResponse: r.partnerResponse,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'تحلیل الگوها انجام نشد.');
        return;
      }
      if (Array.isArray(data.patterns) && data.patterns.length > 0) {
        const mapped = data.patterns.map((p: Record<string, unknown>, idx: number) => ({
          code: `ai_${Date.now()}_${idx}`,
          nameEn: String(p.nameEn || 'Emerging Pattern'),
          nameFa: String(p.nameFa || 'الگوی پیشنهادی'),
          isPreloaded: false,
          occurrenceCount: Number(p.occurrenceCount) || 1,
          context: String(p.context || ''),
          recentExamples: Array.isArray(p.recentExamples) ? p.recentExamples.slice(0, 10).map(String) : [],
          commonTriggers: Array.isArray(p.commonTriggers) ? p.commonTriggers.slice(0, 12).map(String) : [],
          zahraExperience: String(p.zahraExperience || ''),
          rezaExperience: String(p.rezaExperience || ''),
          zahraReaction: String(p.zahraReaction || ''),
          rezaReaction: String(p.rezaReaction || ''),
          needsInvolved: Array.isArray(p.needsInvolved) ? p.needsInvolved.slice(0, 12).map(String) : [],
          alternativesZahra: Array.isArray(p.alternativesZahra) ? p.alternativesZahra.slice(0, 8).map(String) : [],
          alternativesReza: Array.isArray(p.alternativesReza) ? p.alternativesReza.slice(0, 8).map(String) : [],
          explorationQuestions: Array.isArray(p.explorationQuestions) ? p.explorationQuestions.slice(0, 8).map(String) : [],
          notesDistinction: String(p.notesDistinction || ''),
          feedbackZahra: 'unreviewed' as PatternFeedback,
          feedbackReza: 'unreviewed' as PatternFeedback,
        }));
        await onSaveAiPatterns(mapped);
      }
    } catch {
      setErrorMsg('اتصال به سرویس تحلیل الگو برقرار نشد.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-gentle">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#24201E]">الگوهای تکرارشونده‌ی ما</h1>
        <p className="text-sm text-[#665D56] leading-relaxed">
          هر الگو فقط یک «فرضیه» است، نه تشخیص و نه برچسب شخصیتی. هر دو نفر می‌توانند آن را تأیید،
          اصلاح یا رد کنند.
        </p>
      </div>

      {/* Consent bar for AI pattern analysis */}
      <div className="bg-white rounded-2xl border border-[#E2DBD1] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 text-xs text-[#665D56]">
            <p className="text-sm font-semibold text-[#24201E]">تحلیل هوشمند گزارش‌های مشترک</p>
            <p>
              رضایت زهرا: {coupleSettings?.aiPatternConsentZahra ? 'بله' : 'هنوز نه'}
              <span className="mx-2">·</span>
              رضایت رضا: {coupleSettings?.aiPatternConsentReza ? 'بله' : 'هنوز نه'}
            </p>
            <p>دفترچه شخصی هرگز در تحلیل الگوها استفاده نمی‌شود.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void onTogglePatternConsent(!myConsent)}
              className="min-h-[40px] px-4 rounded-xl border border-[#E2DBD1] bg-[#FAF7F2] text-xs font-medium text-[#24201E] cursor-pointer"
            >
              {myConsent ? 'لغو رضایت من' : 'اجازه دادن از طرف من'}
            </button>
            <button
              type="button"
              disabled={!bothConsented || analyzing || sharedReports.length === 0}
              onClick={() => void handleAnalyze()}
              className="min-h-[40px] px-4 rounded-xl bg-[#6E1F2A] text-white text-xs font-medium hover:bg-[#571720] disabled:opacity-45 cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{analyzing ? 'در حال بررسی…' : 'جست‌وجوی الگوی جدید'}</span>
            </button>
          </div>
        </div>
        {errorMsg && (
          <p className="text-xs text-[#8C202E] bg-[#F3E8E9] rounded-xl px-4 py-2.5">{errorMsg}</p>
        )}
      </div>

      {/* Empty seed prompt (explicit user action per quota guidelines) */}
      {patterns.length === 0 && (
        <div className="bg-white rounded-2xl border border-[#E2DBD1] p-8 text-center space-y-4">
          <p className="text-sm text-[#24201E]">
            ۷ الگوی پایه‌ی گفت‌وگوهای شما هنوز به پایگاه داده اضافه نشده‌اند.
          </p>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeed()}
            className="min-h-[44px] px-6 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] cursor-pointer disabled:opacity-60"
          >
            {seeding ? 'در حال ثبت…' : 'بارگذاری ۷ الگوی اولیه'}
          </button>
        </div>
      )}

      {/* Pattern Cards */}
      <div className="space-y-4">
        {patterns.map((p, idx) => {
          const isOpen = expandedId === p.id;
          const myFeedback = member.persona === 'zahra' ? p.feedbackZahra : p.feedbackReza;
          return (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-[#E2DBD1] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : p.id)}
                className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-right hover:bg-[#FAF7F2] transition-colors cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs text-[#665D56]">
                    <span>الگوی {(idx + 1).toLocaleString('fa-IR')}</span>
                    <span className="mx-2">·</span>
                    <span className="tabular-nums">
                      {p.occurrenceCount.toLocaleString('fa-IR')} مورد ثبت‌شده
                    </span>
                    <span className="mx-2">·</span>
                    <span className="ltr-inline">{p.nameEn}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-[#24201E]">{p.nameFa}</h2>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 shrink-0 text-[#665D56]" />
                ) : (
                  <ChevronDown className="w-5 h-5 shrink-0 text-[#665D56]" />
                )}
              </button>

              {isOpen && (
                <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-[#E2DBD1] space-y-5 text-sm leading-relaxed">
                  <p className="text-[#24201E]">{p.context}</p>

                  {p.commonTriggers.length > 0 && (
                    <div className="space-y-1.5">
                      <h3 className="font-semibold text-[#24201E]">محرک‌های رایج</h3>
                      <ul className="list-disc pr-5 text-[#24201E] space-y-1">
                        {p.commonTriggers.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {p.recentExamples.length > 0 && (
                    <div className="space-y-1.5">
                      <h3 className="font-semibold text-[#24201E]">نمونه‌های اخیر</h3>
                      <ul className="list-disc pr-5 text-[#665D56] space-y-1">
                        {p.recentExamples.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-[#FAF7F2] border border-[#E2DBD1] p-4 space-y-2">
                      <h4 className="font-semibold text-[#6E1F2A]">تجربه‌ی احتمالی زهرا</h4>
                      <p>{p.zahraExperience}</p>
                      <p className="text-xs text-[#665D56]">واکنش رایج: {p.zahraReaction}</p>
                    </div>
                    <div className="rounded-xl bg-[#FAF7F2] border border-[#E2DBD1] p-4 space-y-2">
                      <h4 className="font-semibold text-[#9C701B]">تجربه‌ی احتمالی رضا</h4>
                      <p>{p.rezaExperience}</p>
                      <p className="text-xs text-[#665D56]">واکنش رایج: {p.rezaReaction}</p>
                    </div>
                  </div>

                  {p.needsInvolved.length > 0 && (
                    <div className="space-y-1.5">
                      <h3 className="font-semibold text-[#24201E]">نیازهایی که ممکنه درگیر باشن</h3>
                      <ul className="list-disc pr-5 space-y-1">
                        {p.needsInvolved.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <h4 className="font-semibold text-[#24201E]">پاسخ‌های جایگزین برای زهرا</h4>
                      <ul className="list-disc pr-5 space-y-1 text-[#24201E]">
                        {p.alternativesZahra.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1.5">
                      <h4 className="font-semibold text-[#24201E]">پاسخ‌های جایگزین برای رضا</h4>
                      <ul className="list-disc pr-5 space-y-1 text-[#24201E]">
                        {p.alternativesReza.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {p.explorationQuestions.length > 0 && (
                    <div className="space-y-1.5 border-t border-[#EFE9E0] pt-4">
                      <h3 className="font-semibold text-[#24201E]">سؤال‌هایی برای بررسی مشترک</h3>
                      <ul className="list-decimal pr-5 space-y-1">
                        {p.explorationQuestions.map((q, i) => (
                          <li key={i}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {p.notesDistinction && (
                    <p className="text-xs text-[#665D56] bg-[#FAF7F2] rounded-xl p-4 leading-relaxed border border-[#E2DBD1]">
                      {p.notesDistinction}
                    </p>
                  )}

                  {/* Feedback from each partner */}
                  <div className="space-y-3 border-t border-[#E2DBD1] pt-4">
                    <div className="text-xs text-[#665D56]">
                      نظر زهرا: <span className="text-[#24201E]">{PATTERN_FEEDBACK_LABELS[p.feedbackZahra]}</span>
                      <span className="mx-3">·</span>
                      نظر رضا: <span className="text-[#24201E]">{PATTERN_FEEDBACK_LABELS[p.feedbackReza]}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {FEEDBACK_OPTIONS.map((fb) => (
                        <button
                          key={fb}
                          type="button"
                          onClick={() => void onUpdateFeedback(p.id, fb)}
                          className={`min-h-[38px] px-3.5 rounded-xl text-xs border transition-colors cursor-pointer ${
                            myFeedback === fb
                              ? 'bg-[#6E1F2A] text-white border-[#6E1F2A]'
                              : 'bg-white text-[#24201E] border-[#E2DBD1] hover:bg-[#FAF7F2]'
                          }`}
                        >
                          {PATTERN_FEEDBACK_LABELS[fb]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
