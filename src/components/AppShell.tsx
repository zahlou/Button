import React from 'react';
import {
  BookOpen,
  Heart,
  Home,
  Inbox,
  Layers,
  Send,
  Settings,
  Users,
} from 'lucide-react';
import type { AppView, MemberProfile } from '../lib/types';

interface AppShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  member: MemberProfile;
  unreadInboxCount: number;
  children: React.ReactNode;
}

const DESKTOP_NAV: { view: AppView; label: string }[] = [
  { view: 'home', label: 'خانه' },
  { view: 'inbox', label: 'صندوق پیام' },
  { view: 'journal', label: 'دفتر من' },
  { view: 'patterns', label: 'الگوهای ما' },
  { view: 'shared_space', label: 'فضای مشترک' },
];

const MOBILE_TABS: { view: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { view: 'home', label: 'خانه', icon: Home },
  { view: 'inbox', label: 'صندوق', icon: Inbox },
  { view: 'journal', label: 'دفتر من', icon: BookOpen },
  { view: 'patterns', label: 'الگوها', icon: Layers },
  { view: 'shared_space', label: 'مشترک', icon: Users },
];

export function AppShell({
  activeView,
  onNavigate,
  member,
  unreadInboxCount,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#F6F2EC] flex flex-col">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-14 bg-[#F6F2EC]/90 backdrop-blur-md border-b border-[#E2DBD1]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-wordmark text-lg font-semibold text-[#24201E] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#6E1F2A] transition-colors"
          >
            THE BUTTON
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6">
            {DESKTOP_NAV.map((item) => {
              const isActive =
                activeView === item.view ||
                (item.view === 'inbox' && (activeView === 'sent' || activeView === 'thread'));
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  className={`text-sm whitespace-nowrap shrink-0 py-1 border-b transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#6E1F2A] font-medium border-[#6E1F2A]'
                      : 'text-[#665D56] border-transparent hover:text-[#24201E]'
                  }`}
                >
                  {item.label}
                  {item.view === 'inbox' && unreadInboxCount > 0 && (
                    <span className="mr-1.5 text-xs tabular-nums text-[#6E1F2A]">
                      ({unreadInboxCount.toLocaleString('fa-IR')})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (account/settings) */}
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-[#E2DBD1] text-sm font-medium text-[#24201E] hover:border-[#CFC6BA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#665D56]" />
            <span>{member.displayName}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-24 md:pb-14">
        {children}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-[#E2DBD1] py-6">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 flex items-center justify-between text-xs text-[#665D56]">
          <span>THE BUTTON · فضای خصوصی زهرا و رضا</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('sent')}
              className="hover:text-[#24201E] cursor-pointer flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>گزارش‌های ارسال‌شده</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('happiness')}
              className="hover:text-[#24201E] cursor-pointer flex items-center gap-1.5"
            >
              <Heart className="w-3.5 h-3.5" />
              <span>چیزهایی که حالم رو خوب می‌کنن</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (combined sticky height <= 116px, under 15% of mobile viewport) */}
      <nav
        aria-label="ناوبری اصلی"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#E2DBD1] grid grid-cols-5 items-center pb-safe"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            activeView === tab.view ||
            (tab.view === 'inbox' && (activeView === 'sent' || activeView === 'thread'));
          return (
            <button
              key={tab.view}
              type="button"
              onClick={() => onNavigate(tab.view)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                isActive ? 'text-[#6E1F2A]' : 'text-[#665D56]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium whitespace-nowrap">
                {tab.label}
                {tab.view === 'inbox' && unreadInboxCount > 0 && (
                  <span className="mr-0.5 tabular-nums">
                    {unreadInboxCount.toLocaleString('fa-IR')}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
