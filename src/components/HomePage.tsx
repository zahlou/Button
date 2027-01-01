import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  Heart,
  Inbox,
  Layers,
  Send,
  Users,
} from 'lucide-react';
import type { AppView, MemberProfile, PrivateReport } from '../lib/types';
import { formatJalaliDate } from '../lib/jalali';

interface HomePageProps {
  member: MemberProfile;
  unreadInboxCount: number;
  sentCount: number;
  journalCount: number;
  patternCount: number;
  happinessCount: number;
  sharedCount: number;
  recentDrafts: PrivateReport[];
  onStartRed: () => void;
  onStartYellow: () => void;
  onResumeDraft: (draft: PrivateReport) => void;
  onNavigate: (view: AppView) => void;
}

const PERSPECTIVES_ART = '/src/assets/images/two_perspectives_art_1798831653903.jpg';

export function HomePage({
  member,
  unreadInboxCount,
  sentCount,
  journalCount,
  patternCount,
  happinessCount,
  sharedCount,
  recentDrafts,
  onStartRed,
  onStartYellow,
  onResumeDraft,
  onNavigate,
}: HomePageProps) {
  const sections: {
    view: AppView;
    titleFa: string;
    titleEn: string;
    desc: string;
    meta: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      view: 'journal',
      titleFa: 'دفتر شخصی من',
      titleEn: 'My Journal',
      desc: 'کاملاً خصوصی، بدون اشتراک‌گذاری خودکار. برای نوشتن آزاد و تأمل‌های شخصی.',
      meta: `${journalCount.toLocaleString('fa-IR')} یادداشت`,
      icon: BookOpen,
    },
    {
      view: 'inbox',
      titleFa: 'صندوق پیام‌های من',
      titleEn: 'My Inbox',
      desc: 'گزارش‌های دریافت‌شده و پاسخ‌ها، با فرصت کافی برای مکث و پاسخ‌گویی.',
      meta:
        unreadInboxCount > 0
          ? `${unreadInboxCount.toLocaleString('fa-IR')} پیام در انتظار بررسی`
          : 'همه خوانده شده‌اند',
      icon: Inbox,
    },
    {
      view: 'sent',
      titleFa: 'گزارش‌های ارسال‌شده',
      titleEn: 'Sent Reports',
      desc: 'پیگیری گزارش‌های به اشتراک گذاشته‌شده و مرور پیش‌نویس‌های ذخیره‌شده.',
      meta: `${sentCount.toLocaleString('fa-IR')} گزارش`,
      icon: Send,
    },
    {
      view: 'patterns',
      titleFa: 'الگوهای تکرارشونده‌ی ما',
      titleEn: 'Our Patterns',
      desc: 'مرور فرضیه‌های بی‌طرف درباره چرخه‌های تکراری، با امکان تأیید یا رد هر دو نفر.',
      meta: `${patternCount.toLocaleString('fa-IR')} الگو`,
      icon: Layers,
    },
    {
      view: 'happiness',
      titleFa: 'چیزهایی که حالم رو خوب می‌کنن',
      titleEn: 'Things That Make Me Happy',
      desc: 'فهرست شخصی و قابل ویرایشِ چیزهایی که واقعاً به بهتر شدن حال هر کدام کمک می‌کنند.',
      meta: `${happinessCount.toLocaleString('fa-IR')} مورد ثبت‌شده`,
      icon: Heart,
    },
    {
      view: 'shared_space',
      titleFa: 'فضای مشترک ما',
      titleEn: 'Our Shared Space',
      desc: 'خلاصه‌های درک متقابل، توافق‌های پذیرفته‌شده و یادداشت‌های مشترک.',
      meta: `${sharedCount.toLocaleString('fa-IR')} گفت‌وگو`,
      icon: Users,
    },
  ];

  return (
    <div className="space-y-10 sm:space-y-12 animate-gentle">
      {/* Calm Welcome & Core Principle */}
      <section className="flex flex-col lg:flex-row items-stretch justify-between gap-8 pb-2">
        <div className="flex-1 flex flex-col justify-center space-y-4">
          <p className="text-xs text-[#665D56]">
            {member.displayName} · {formatJalaliDate(new Date())}
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#24201E] leading-tight">
            پیش از واکنش، کمی مکث کنیم.
          </h1>
          <p className="text-sm sm:text-base text-[#665D56] leading-relaxed max-w-xl">
            درک کردن احساسِ کسی به‌معنی موافق بودن با برداشتش نیست؛ مخالف بودن با برداشتش هم
            به‌معنی بی‌اعتبار کردن احساسش نیست.
          </p>
        </div>

        <div className="hidden lg:block w-[360px] shrink-0 rounded-2xl overflow-hidden border border-[#E2DBD1] bg-white">
          <img
            src={PERSPECTIVES_ART}
            alt="دو دایره‌ی هم‌پوشان با آبرنگ زرد و زرشکی نماد دو دیدگاه متفاوت"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover aspect-[16/10]"
          />
        </div>
      </section>

      {/* Two Visually Prominent Buttons */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {/* RED BUTTON — THE BUTTON */}
        <button
          type="button"
          onClick={onStartRed}
          className="group relative text-right rounded-3xl bg-[#6E1F2A] hover:bg-[#5B1822] text-[#FDF9F6] p-7 sm:p-9 transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[250px] sm:min-h-[270px] active:scale-[0.99]"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="font-wordmark text-sm tracking-[0.08em] text-[#F1D8DB]">
                RED BUTTON · THE BUTTON
              </span>
              <span className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center group-hover:-translate-x-1 transition-transform">
                <ArrowLeft className="w-5 h-5" />
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold leading-snug">
              قبل از اینکه کسی رو پس بزنی، یک لحظه مکث کن.
            </h2>
          </div>

          <div className="pt-6 border-t border-white/15 flex items-center justify-between text-xs text-[#EAD6D8]">
            <span>خشم، طردشدگی، نادیده گرفته شدن، یا میل به قطع ارتباط</span>
            <span className="shrink-0 mr-3 font-medium">۹ گام ساختاریافته</span>
          </div>
        </button>

        {/* YELLOW BUTTON — ANXIETY */}
        <button
          type="button"
          onClick={onStartYellow}
          className="group relative text-right rounded-3xl bg-[#F3E6C4] hover:bg-[#ECDCAC] border border-[#DFCCA0] text-[#2B2314] p-7 sm:p-9 transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[250px] sm:min-h-[270px] active:scale-[0.99]"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="font-wordmark text-sm tracking-[0.08em] text-[#7A5714]">
                YELLOW BUTTON · ANXIETY
              </span>
              <span className="w-10 h-10 rounded-full bg-[#B88625]/15 flex items-center justify-center text-[#7A5714] group-hover:-translate-x-1 transition-transform">
                <ArrowLeft className="w-5 h-5" />
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold leading-snug">
              واقعاً اتفاقی افتاده یا ذهنت داره جاهای خالی رو پر می‌کنه؟
            </h2>
          </div>

          <div className="pt-6 border-t border-[#D8C18D] flex items-center justify-between text-xs text-[#5E481B]">
            <span>اضطراب، نشخوار ذهنی، ابهام یا ترس از برداشت نادرست</span>
            <span className="shrink-0 mr-3 font-medium">۵ گام کوتاه و آرام</span>
          </div>
        </button>
      </section>

      {/* Active Private Drafts (resume seamlessly) */}
      {recentDrafts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-[#24201E]">پیش‌نویس‌های خصوصی ناتمام</h2>
          <div className="divide-y divide-[#E2DBD1] border-y border-[#E2DBD1]">
            {recentDrafts.slice(0, 3).map((draft) => (
              <button
                key={draft.id}
                type="button"
                onClick={() => onResumeDraft(draft)}
                className="w-full py-4 flex items-center justify-between gap-4 text-right hover:bg-white/60 px-2 transition-colors cursor-pointer"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium text-[#24201E] truncate">
                    {draft.title || (draft.reportType === 'red' ? 'پیش‌نویس دکمه قرمز' : 'پیش‌نویس اضطراب')}
                  </p>
                  <p className="text-xs text-[#665D56]">
                    {draft.reportType === 'red' ? 'THE BUTTON' : 'ANXIETY'}
                    <span className="mx-2">·</span>
                    گام {draft.currentStep.toLocaleString('fa-IR')} از{' '}
                    {draft.reportType === 'red' ? '۹' : '۵'}
                    <span className="mx-2">·</span>
                    فقط برای شما قابل مشاهده
                  </p>
                </div>
                <span className="text-xs font-medium text-[#6E1F2A] whitespace-nowrap shrink-0">
                  ادامه نوشتن
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Six Home Sections */}
      <section className="space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold text-[#24201E]">بخش‌های فضای شما</h2>
          <span className="text-xs text-[#665D56]">واکنش → تأمل → درک → گفت‌وگو → مسئولیت‌پذیری</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <button
                key={sec.view}
                type="button"
                onClick={() => onNavigate(sec.view)}
                className="group text-right bg-white rounded-2xl border border-[#E2DBD1] hover:border-[#C9BEB0] p-6 transition-colors cursor-pointer flex flex-col justify-between min-h-[168px]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <Icon className="w-5 h-5 text-[#6E1F2A]" />
                    <span className="text-xs text-[#665D56] tabular-nums">{sec.meta}</span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[#24201E] group-hover:text-[#6E1F2A] transition-colors">
                      {sec.titleFa}
                    </h3>
                    <p className="text-xs text-[#8A7F76] ltr-inline text-right">{sec.titleEn}</p>
                  </div>
                </div>
                <p className="text-xs text-[#665D56] leading-relaxed pt-4">{sec.desc}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
