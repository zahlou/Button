import React, { useState } from 'react';
import { Lock, LogOut, ShieldCheck } from 'lucide-react';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import type { CoupleSettings, Persona } from '../lib/types';

interface AuthGateProps {
  mode: 'signed_out' | 'onboarding' | 'not_invited';
  userEmail: string;
  coupleSettings: CoupleSettings | null;
  suggestedPersona: Persona | null;
  errorMsg: string;
  busy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onClaimAccount: (params: {
    persona: Persona;
    displayName: string;
    partnerEmail: string;
  }) => Promise<void>;
}

const HERO_IMG = '/src/assets/images/calm_linen_hero_1798831653596.jpg';

export function AuthGate({
  mode,
  userEmail,
  suggestedPersona,
  errorMsg,
  busy,
  onSignIn,
  onSignOut,
  onClaimAccount,
}: AuthGateProps) {
  const isAdmin = userEmail.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
  const [persona, setPersona] = useState<Persona>(suggestedPersona ?? 'zahra');
  const [displayName, setDisplayName] = useState(
    (suggestedPersona ?? 'zahra') === 'zahra' ? 'زهرا' : 'رضا'
  );
  const [partnerEmail, setPartnerEmail] = useState('');

  const handlePersonaSelect = (p: Persona) => {
    setPersona(p);
    setDisplayName(p === 'zahra' ? 'زهرا' : 'رضا');
  };

  return (
    <div className="min-h-screen bg-[#F6F2EC] flex flex-col lg:flex-row">
      {/* Editorial visual panel */}
      <div className="relative lg:w-1/2 min-h-[260px] lg:min-h-screen overflow-hidden bg-[#2C2523]">
        <img
          src={HERO_IMG}
          alt="نور آرام صبحگاهی روی دیوار کرم و کاسه‌ی زرشکی"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1615]/85 via-[#1C1615]/30 to-transparent" />
        <div className="relative z-10 h-full flex flex-col justify-between p-8 lg:p-14 text-[#FBF8F4]">
          <div className="font-wordmark text-xl font-semibold tracking-[0.08em]">
            THE BUTTON
          </div>
          <div className="max-w-md space-y-4">
            <p className="text-2xl lg:text-3xl font-semibold leading-snug">
              برای فهمیدن، نه برای بردن بحث.
            </p>
            <p className="text-sm lg:text-base text-[#EAE2D7] leading-relaxed">
              درک کردن احساسِ کسی به‌معنی موافق بودن با برداشتش نیست؛ مخالف بودن با برداشتش هم
              به‌معنی بی‌اعتبار کردن احساسش نیست.
            </p>
          </div>
        </div>
      </div>

      {/* Authentication / onboarding panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md space-y-8 animate-gentle">
          {mode === 'signed_out' && (
            <>
              <div className="space-y-3">
                <p className="text-xs text-[#665D56]">فضای خصوصی و دعوت‌نامه‌ای · ویژه زهرا و رضا</p>
                <h1 className="text-3xl font-semibold text-[#24201E] leading-tight">
                  خوش آمدید
                </h1>
                <p className="text-sm text-[#665D56] leading-relaxed">
                  این فضا تنها برای دو نفر طراحی شده است. دفترچه‌ی شخصی و پیش‌نویس‌های شما در
                  سطح پایگاه داده خصوصی باقی می‌مانند و تنها گزارش‌هایی که خودتان انتخاب کنید
                  به اشتراک گذاشته می‌شوند.
                </p>
              </div>

              <div className="space-y-4 pt-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onSignIn}
                  className="w-full min-h-[48px] rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{busy ? 'در حال اتصال…' : 'ورود با حساب گوگل'}</span>
                </button>
                {errorMsg && (
                  <p className="text-xs text-[#8C202E] leading-relaxed bg-[#F3E8E9] border border-[#DFC4C8] rounded-xl px-4 py-3">
                    {errorMsg}
                  </p>
                )}
              </div>

              <div className="pt-6 border-t border-[#E2DBD1] flex items-start gap-3 text-xs text-[#665D56] leading-relaxed">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#6E1F2A]" />
                <span>
                  دسترسی به دفترچه شخصی، پیش‌نویس‌ها و بار فشارهای بیرونی به‌صورت پیش‌فرض فقط
                  برای صاحب حساب مجاز است.
                </span>
              </div>
            </>
          )}

          {mode === 'onboarding' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void onClaimAccount({
                  persona,
                  displayName: displayName.trim() || (persona === 'zahra' ? 'زهرا' : 'رضا'),
                  partnerEmail: partnerEmail.trim().toLowerCase(),
                });
              }}
              className="space-y-6"
            >
              <div className="space-y-2">
                <p className="text-xs text-[#665D56] ltr-inline text-right">{userEmail}</p>
                <h1 className="text-2xl font-semibold text-[#24201E]">راه‌اندازی حساب شخصی</h1>
                <p className="text-sm text-[#665D56] leading-relaxed">
                  هویت حساب خود را انتخاب کنید تا فضای خصوصی و صندوق پیام‌هایتان آماده شود.
                </p>
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-medium text-[#24201E]">این حساب متعلق به چه کسی است؟</span>
                <div className="grid grid-cols-2 gap-3">
                  {(['zahra', 'reza'] as Persona[]).map((p) => {
                    const locked = !isAdmin && suggestedPersona !== null && suggestedPersona !== p;
                    const active = persona === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        disabled={locked}
                        onClick={() => handlePersonaSelect(p)}
                        className={`min-h-[48px] rounded-xl border text-sm font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          active
                            ? 'bg-[#6E1F2A] text-white border-[#6E1F2A]'
                            : 'bg-white text-[#24201E] border-[#E2DBD1] hover:bg-[#FAF7F2]'
                        }`}
                      >
                        {p === 'zahra' ? 'زهرا' : 'رضا'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-[#24201E]">نام نمایشی</label>
                <input
                  type="text"
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-white border border-[#E2DBD1] px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#6E1F2A]/20 focus:border-[#6E1F2A]"
                />
              </div>

              {isAdmin && (
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-[#24201E]">
                    ایمیل گوگل {persona === 'zahra' ? 'رضا' : 'زهرا'} (اختیاری — بعداً هم قابل تنظیم است)
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    maxLength={200}
                    value={partnerEmail}
                    onChange={(e) => setPartnerEmail(e.target.value)}
                    placeholder="partner@gmail.com"
                    className="w-full min-h-[44px] rounded-xl bg-white border border-[#E2DBD1] px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#6E1F2A]/20 focus:border-[#6E1F2A]"
                  />
                  <p className="text-xs text-[#665D56] leading-relaxed">
                    فقط این ایمیل مجاز به ورود و دسترسی به فضای مشترک خواهد بود.
                  </p>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-[#8C202E] leading-relaxed bg-[#F3E8E9] border border-[#DFC4C8] rounded-xl px-4 py-3">
                  {errorMsg}
                </p>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 min-h-[48px] rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {busy ? 'در حال ذخیره…' : 'ورود به THE BUTTON'}
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[48px] px-4 rounded-xl border border-[#E2DBD1] bg-white text-[#665D56] hover:text-[#24201E] transition-colors cursor-pointer"
                  aria-label="خروج"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {mode === 'not_invited' && (
            <div className="space-y-5">
              <div className="w-11 h-11 rounded-xl bg-[#F3E8E9] flex items-center justify-center text-[#6E1F2A]">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold text-[#24201E]">دسترسی محدود است</h1>
                <p className="text-sm text-[#665D56] leading-relaxed">
                  این برنامه به‌صورت دعوت‌نامه‌ای و فقط برای حساب‌های ثبت‌شده‌ی زهرا و رضا در
                  دسترس است. ایمیل فعلی شما{' '}
                  <span className="ltr-inline font-medium text-[#24201E]">{userEmail}</span> در
                  فهرست دعوت‌شده‌ها نیست.
                </p>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full min-h-[44px] rounded-xl border border-[#E2DBD1] bg-white text-sm font-medium text-[#24201E] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
              >
                خروج و ورود با حساب دیگر
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
