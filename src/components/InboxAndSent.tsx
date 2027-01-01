import React, { useState } from 'react';
import { ArrowLeft, Lock, Trash2 } from 'lucide-react';
import { PERSONA_LABELS, STATUS_LABELS } from '../data/constants';
import { formatJalaliDate } from '../lib/jalali';
import type { PrivateReport, SharedReport } from '../lib/types';

export function InboxView({
  incomingReports,
  onOpenReport,
}: {
  incomingReports: SharedReport[];
  onOpenReport: (report: SharedReport) => void;
}) {
  const [filter, setFilter] = useState<'all' | 'new' | 'awaiting' | 'answered' | 'paused' | 'resolved'>('all');

  const filtered = incomingReports.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'new') return !r.openedByRecipient;
    if (filter === 'awaiting') return r.status === 'sent' || r.status === 'awaiting_response' || r.status === 'responding';
    if (filter === 'answered') return r.status === 'answered';
    if (filter === 'paused') return r.status === 'paused';
    if (filter === 'resolved') return r.status === 'resolved';
    return true;
  });

  const tabs: { key: typeof filter; label: string }[] = [
    { key: 'all', label: 'همه' },
    { key: 'new', label: 'جدید' },
    { key: 'awaiting', label: 'در انتظار پاسخ' },
    { key: 'answered', label: 'پاسخ داده‌شده' },
    { key: 'paused', label: 'متوقف‌شده' },
    { key: 'resolved', label: 'حل‌شده' },
  ];

  return (
    <div className="space-y-6 animate-gentle">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#24201E]">صندوق پیام‌های من</h1>
        <p className="text-sm text-[#665D56]">
          هیچ شمارش معکوس یا اجباری برای پاسخ فوری نیست. خواندن به‌معنی موافقت نیست.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 bg-[#EFE9E0] p-1 rounded-xl w-fit max-w-full overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === t.key
                ? 'bg-white text-[#24201E] shadow-xs'
                : 'text-[#665D56] hover:text-[#24201E]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2DBD1] p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#24201E]">پیامی در این بخش نیست</p>
          <p className="text-xs text-[#665D56]">
            وقتی گزارشی برای شما ارسال شود، اینجا نمایش داده می‌شود.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E2DBD1] bg-white rounded-2xl border border-[#E2DBD1] overflow-hidden">
          {filtered.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => onOpenReport(r)}
              className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-right hover:bg-[#FAF7F2] transition-colors cursor-pointer"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#665D56]">
                  <span className={r.reportType === 'red' ? 'text-[#6E1F2A] font-medium' : 'text-[#9C701B] font-medium'}>
                    {r.reportType === 'red' ? 'THE BUTTON' : 'ANXIETY'}
                  </span>
                  <span>·</span>
                  <span>از {PERSONA_LABELS[r.senderPersona]}</span>
                  <span>·</span>
                  <span>{formatJalaliDate(r.createdAt)}</span>
                  {!r.openedByRecipient && (
                    <>
                      <span>·</span>
                      <span className="text-[#6E1F2A] font-medium">خوانده‌نشده</span>
                    </>
                  )}
                </div>
                <p className="text-base font-semibold text-[#24201E] truncate">{r.title}</p>
                <p className="text-xs text-[#665D56]">{STATUS_LABELS[r.status]}</p>
              </div>
              <ArrowLeft className="w-4 h-4 shrink-0 text-[#665D56]" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SentReportsView({
  sentReports,
  privateDrafts,
  onOpenReport,
  onResumeDraft,
  onDeleteDraft,
}: {
  sentReports: SharedReport[];
  privateDrafts: PrivateReport[];
  onOpenReport: (report: SharedReport) => void;
  onResumeDraft: (draft: PrivateReport) => void;
  onDeleteDraft: (draftId: string) => void;
}) {
  return (
    <div className="space-y-8 animate-gentle">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#24201E]">گزارش‌های ارسال‌شده</h1>
        <p className="text-sm text-[#665D56]">
          مرور گزارش‌های اشتراک‌گذاشته‌شده و پیش‌نویس‌های خصوصیِ ذخیره‌شده‌ی شما.
        </p>
      </div>

      {/* Shared */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#24201E]">گزارش‌های به اشتراک گذاشته‌شده</h2>
        {sentReports.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2DBD1] p-8 text-center text-sm text-[#665D56]">
            هنوز گزارشی ارسال نکرده‌اید.
          </div>
        ) : (
          <div className="divide-y divide-[#E2DBD1] bg-white rounded-2xl border border-[#E2DBD1] overflow-hidden">
            {sentReports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpenReport(r)}
                className="w-full p-5 flex items-center justify-between gap-4 text-right hover:bg-[#FAF7F2] transition-colors cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#665D56]">
                    <span className={r.reportType === 'red' ? 'text-[#6E1F2A] font-medium' : 'text-[#9C701B] font-medium'}>
                      {r.reportType === 'red' ? 'THE BUTTON' : 'ANXIETY'}
                    </span>
                    <span>·</span>
                    <span>برای {PERSONA_LABELS[r.recipientPersona]}</span>
                    <span>·</span>
                    <span>{formatJalaliDate(r.createdAt)}</span>
                  </div>
                  <p className="text-base font-semibold text-[#24201E] truncate">{r.title}</p>
                  <p className="text-xs text-[#665D56]">
                    {STATUS_LABELS[r.status]} · {r.openedByRecipient ? 'باز شده' : 'هنوز باز نشده'}
                  </p>
                </div>
                <ArrowLeft className="w-4 h-4 shrink-0 text-[#665D56]" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Private saved reports & drafts */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#6E1F2A]" />
          <h2 className="text-base font-semibold text-[#24201E]">پیش‌نویس‌ها و ذخیره‌های خصوصی</h2>
        </div>
        {privateDrafts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2DBD1] p-8 text-center text-sm text-[#665D56]">
            پیش‌نویس خصوصی وجود ندارد.
          </div>
        ) : (
          <div className="divide-y divide-[#E2DBD1] bg-white rounded-2xl border border-[#E2DBD1] overflow-hidden">
            {privateDrafts.map((d) => (
              <div
                key={d.id}
                className="p-5 flex items-center justify-between gap-4 hover:bg-[#FAF7F2] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onResumeDraft(d)}
                  className="flex-1 text-right space-y-1 min-w-0 cursor-pointer"
                >
                  <p className="text-sm font-semibold text-[#24201E] truncate">
                    {d.title || 'یادداشت خصوصی'}
                  </p>
                  <p className="text-xs text-[#665D56]">
                    {d.reportType === 'red' ? 'THE BUTTON' : 'ANXIETY'}
                    <span className="mx-2">·</span>
                    گام {d.currentStep.toLocaleString('fa-IR')}
                    <span className="mx-2">·</span>
                    {d.status === 'saved_private'
                      ? 'ذخیره خصوصی'
                      : d.status === 'shared'
                      ? 'نسخه‌ی خصوصی ارسال‌شده'
                      : 'پیش‌نویس'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteDraft(d.id)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#665D56] hover:text-[#8C202E] cursor-pointer"
                  aria-label="حذف پیش‌نویس"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
