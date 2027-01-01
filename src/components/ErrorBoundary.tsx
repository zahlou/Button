import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'خطای غیرمنتظره‌ای رخ داد.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F2EC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E2DBD1] rounded-2xl p-8 text-center space-y-4">
            <h1 className="text-xl font-semibold text-[#24201E]">مشکلی پیش آمد</h1>
            <p className="text-sm text-[#665D56] leading-relaxed">
              در بارگذاری این بخش خطایی رخ داد. اطلاعات ذخیره‌شده‌ی شما محفوظ است.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] transition-colors cursor-pointer"
            >
              بارگذاری مجدد
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
