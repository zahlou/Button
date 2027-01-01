import React, { useState } from 'react';
import { ArrowLeft, LogOut, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import { PERSONA_LABELS, STATUS_LABELS } from '../data/constants';
import { formatJalaliDate } from '../lib/jalali';
import type {
  CoupleSettings,
  MemberProfile,
  Persona,
  SharedNote,
  SharedReport,
} from '../lib/types';

export function SharedSpaceView({
  sharedReports,
  sharedNotes,
  member,
  onOpenReport,
  onAddSharedNote,
  onToggleNoteAcceptance,
  onDeleteSharedNote,
}: {
  sharedReports: SharedReport[];
  sharedNotes: SharedNote[];
  member: MemberProfile;
  onOpenReport: (report: SharedReport) => void;
  onAddSharedNote: (params: {
    title: string;
    content: string;
    noteType: SharedNote['noteType'];
  }) => Promise<void>;
  onToggleNoteAcceptance: (note: SharedNote) => Promise<void>;
  onDeleteSharedNote: (id: string) => Promise<void>;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [noteType, setNoteType] = useState<SharedNote['noteType']>('agreement');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onAddSharedNote({ title: title.trim(), content: content.trim(), noteType });
    setTitle('');
    setContent('');
    setAdding(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-gentle">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#24201E]">فضای مشترک ما</h1>
        <p className="text-sm text-[#665D56]">
          گزارش‌های اشتراک‌گذاشته‌شده، خلاصه‌های درک متقابل، توافق‌های پذیرفته‌شده و یادداشت‌های
          مشترک. دفترچه‌ی شخصی هرگز اینجا نمایش داده نمی‌شود.
        </p>
      </div>

      {/* Shared Notes & Agreements */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-[#24201E]">توافق‌ها و یادداشت‌های مشترک</h2>
          <button
            type="button"
            onClick={() => setAdding(!adding)}
            className="min-h-[40px] px-4 rounded-xl bg-[#6E1F2A] text-white text-xs font-medium cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>افزودن یادداشت یا توافق</span>
          </button>
        </div>

        {adding && (
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-2xl border border-[#E2DBD1] p-5 space-y-4"
          >
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { value: 'agreement', label: 'توافق پیشنهادی' },
                  { value: 'note', label: 'یادداشت مشترک' },
                  { value: 'reminder', label: 'یادآور آرام' },
                ] as { value: SharedNote['noteType']; label: string }[]
              ).map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setNoteType(t.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${
                    noteType === t.value
                      ? 'bg-[#6E1F2A] text-white border-[#6E1F2A]'
                      : 'bg-white text-[#665D56] border-[#E2DBD1]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان"
              className="w-full min-h-[44px] rounded-xl border border-[#E2DBD1] px-4 text-sm"
            />
            <textarea
              rows={3}
              maxLength={4000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="جزئیات…"
              className="w-full rounded-xl border border-[#E2DBD1] px-4 py-2.5 text-sm"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="min-h-[40px] px-5 rounded-xl bg-[#6E1F2A] text-white text-xs font-medium cursor-pointer"
              >
                ثبت
              </button>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="min-h-[40px] px-4 rounded-xl border border-[#E2DBD1] text-xs cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </form>
        )}

        {sharedNotes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2DBD1] p-8 text-center text-sm text-[#665D56]">
            هنوز توافق یا یادداشت مشترکی ثبت نشده است.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sharedNotes.map((n) => (
              <div
                key={n.id}
                className="bg-white rounded-2xl border border-[#E2DBD1] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-[#665D56]">
                      {n.noteType === 'agreement'
                        ? 'توافق'
                        : n.noteType === 'reminder'
                        ? 'یادآور'
                        : 'یادداشت'}
                      <span className="mx-2">·</span>
                      از {PERSONA_LABELS[n.authorPersona]}
                    </p>
                    <h3 className="text-base font-semibold text-[#24201E]">{n.title}</h3>
                  </div>
                  {n.authorUid === member.uid && (
                    <button
                      type="button"
                      onClick={() => void onDeleteSharedNote(n.id)}
                      className="p-1.5 text-[#665D56] hover:text-[#8C202E] cursor-pointer"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <p className="text-sm text-[#24201E] whitespace-pre-line leading-relaxed">
                  {n.content}
                </p>
                {n.noteType === 'agreement' && (
                  <div className="flex items-center justify-between pt-3 border-t border-[#EFE9E0] text-xs">
                    <span className="text-[#665D56]">
                      زهرا: {n.acceptedZahra ? 'تأیید' : 'منتظر'} · رضا:{' '}
                      {n.acceptedReza ? 'تأیید' : 'منتظر'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void onToggleNoteAcceptance(n)}
                      className="text-[#6E1F2A] font-medium cursor-pointer"
                    >
                      {(member.persona === 'zahra' && n.acceptedZahra) ||
                      (member.persona === 'reza' && n.acceptedReza)
                        ? 'لغو تأیید من'
                        : 'تأیید من'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Shared History */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#24201E]">تاریخچه‌ی گفت‌وگوها و خلاصه‌ها</h2>
        {sharedReports.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E2DBD1] p-8 text-center text-sm text-[#665D56]">
            هنوز گفت‌وگوی اشتراک‌گذاشته‌شده‌ای وجود ندارد.
          </div>
        ) : (
          <div className="divide-y divide-[#E2DBD1] bg-white rounded-2xl border border-[#E2DBD1] overflow-hidden">
            {sharedReports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpenReport(r)}
                className="w-full p-5 flex items-center justify-between gap-4 text-right hover:bg-[#FAF7F2] transition-colors cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs text-[#665D56]">
                    <span>{r.reportType === 'red' ? 'THE BUTTON' : 'ANXIETY'}</span>
                    <span className="mx-2">·</span>
                    <span>
                      {PERSONA_LABELS[r.senderPersona]} ← {PERSONA_LABELS[r.recipientPersona]}
                    </span>
                    <span className="mx-2">·</span>
                    <span>{formatJalaliDate(r.createdAt)}</span>
                  </div>
                  <p className="text-base font-semibold text-[#24201E] truncate">{r.title}</p>
                  <p className="text-xs text-[#665D56]">
                    {STATUS_LABELS[r.status]}
                    {r.hasMutualSummary ? ' · دارای خلاصه‌ی درک متقابل' : ''}
                  </p>
                </div>
                <ArrowLeft className="w-4 h-4 shrink-0 text-[#665D56]" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function SettingsView({
  member,
  coupleSettings,
  onSaveInviteEmails,
  onTogglePatternConsent,
  onSwitchPersonaAdmin,
  onSignOut,
}: {
  member: MemberProfile;
  coupleSettings: CoupleSettings | null;
  onSaveInviteEmails: (zahraEmail: string, rezaEmail: string) => Promise<void>;
  onTogglePatternConsent: (consent: boolean) => Promise<void>;
  onSwitchPersonaAdmin: (nextPersona: Persona) => Promise<void>;
  onSignOut: () => void;
}) {
  const isAdmin = member.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
  const [zahraEmail, setZahraEmail] = useState(coupleSettings?.zahraEmail || '');
  const [rezaEmail, setRezaEmail] = useState(coupleSettings?.rezaEmail || '');
  const [savedNotice, setSavedNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const myConsent =
    member.persona === 'zahra'
      ? coupleSettings?.aiPatternConsentZahra ?? false
      : coupleSettings?.aiPatternConsentReza ?? false;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setBusy(true);
      await onSaveInviteEmails(zahraEmail.trim().toLowerCase(), rezaEmail.trim().toLowerCase());
      setSavedNotice('ایمیل‌های مجاز ذخیره شدند.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-gentle">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-[#24201E]">حساب و حریم خصوصی</h1>
        <p className="text-sm text-[#665D56]">
          نقش فعلی: <span className="font-medium text-[#24201E]">{PERSONA_LABELS[member.persona]}</span>
          <span className="mx-2">·</span>
          <span className="ltr-inline">{member.email}</span>
        </p>
      </div>

      {/* Privacy & AI Consent */}
      <div className="bg-white rounded-2xl border border-[#E2DBD1] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#6E1F2A]" />
          <h2 className="text-base font-semibold text-[#24201E]">تنظیمات رضایت و حریم خصوصی</h2>
        </div>
        <p className="text-sm text-[#665D56] leading-relaxed">
          دفترچه‌ی شخصی و پیش‌نویس‌های شما در پایگاه داده کاملاً ایزوله هستند. تحلیل الگوها فقط
          زمانی اجرا می‌شود که هم زهرا و هم رضا رضایت خود را فعال کنند.
        </p>
        <button
          type="button"
          onClick={() => void onTogglePatternConsent(!myConsent)}
          className="min-h-[42px] px-4 rounded-xl border border-[#E2DBD1] bg-[#FAF7F2] text-sm font-medium text-[#24201E] cursor-pointer"
        >
          رضایت من برای تحلیل الگوهای مشترک: {myConsent ? 'فعال' : 'غیرفعال'}
        </button>
      </div>

      {/* Admin Invite-only Configuration */}
      {isAdmin && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-[#E2DBD1] p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#24201E]">مدیریت دعوت‌نامه‌ها (ویژه مدیر)</h2>
          <p className="text-xs text-[#665D56] leading-relaxed">
            فقط این دو ایمیل گوگل مجاز به ورود به فضای THE BUTTON هستند.
          </p>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">ایمیل گوگل زهرا</label>
              <input
                type="email"
                dir="ltr"
                value={zahraEmail}
                onChange={(e) => setZahraEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2DBD1] px-4 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">ایمیل گوگل رضا</label>
              <input
                type="email"
                dir="ltr"
                value={rezaEmail}
                onChange={(e) => setRezaEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#E2DBD1] px-4 text-sm"
              />
            </div>
          </div>
          {savedNotice && <p className="text-xs text-[#6E1F2A]">{savedNotice}</p>}
          <button
            type="submit"
            disabled={busy}
            className="min-h-[42px] px-5 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium cursor-pointer"
          >
            {busy ? 'در حال ذخیره…' : 'ذخیره‌ی ایمیل‌های مجاز'}
          </button>

          <div className="pt-4 border-t border-[#EFE9E0] space-y-2">
            <p className="text-xs text-[#665D56]">تغییر حساب آزمایشی مدیر (برای بررسی تجربه‌ی هر دو نقش):</p>
            <div className="flex gap-2">
              {(['zahra', 'reza'] as Persona[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void onSwitchPersonaAdmin(p)}
                  className={`px-4 py-2 rounded-xl text-xs border cursor-pointer ${
                    member.persona === p
                      ? 'bg-[#6E1F2A] text-white border-[#6E1F2A]'
                      : 'bg-white text-[#24201E] border-[#E2DBD1]'
                  }`}
                >
                  {PERSONA_LABELS[p]}
                </button>
              ))}
            </div>
          </div>
        </form>
      )}

      <button
        type="button"
        onClick={onSignOut}
        className="w-full min-h-[46px] rounded-xl border border-[#E2DBD1] bg-white text-sm font-medium text-[#24201E] hover:bg-[#FAF7F2] cursor-pointer flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" />
        <span>خروج از حساب کاربری</span>
      </button>
    </div>
  );
}
