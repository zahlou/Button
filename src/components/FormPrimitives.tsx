import React from 'react';
import { Check } from 'lucide-react';

export function FieldLabel({
  children,
  hint,
  htmlFor,
}: {
  children: React.ReactNode;
  hint?: string;
  htmlFor?: string;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-[#24201E] leading-relaxed">
        {children}
      </label>
      {hint && <p className="text-xs text-[#665D56] leading-relaxed">{hint}</p>}
    </div>
  );
}

export function TextAreaField({
  label,
  hint,
  value,
  onChange,
  placeholder = 'اینجا بنویس…',
  rows = 3,
  maxLength = 4000,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
}) {
  return (
    <div className="space-y-2">
      <FieldLabel hint={hint}>{label}</FieldLabel>
      <textarea
        rows={rows}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl bg-white border border-[#E2DBD1] px-4 py-3 text-sm text-[#24201E] placeholder:text-[#9A9088] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#6E1F2A]/20 focus:border-[#6E1F2A] transition-colors resize-y"
      />
    </div>
  );
}

export function TextInputField({
  label,
  hint,
  value,
  onChange,
  placeholder = '',
  maxLength = 200,
  dir,
  type = 'text',
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  maxLength?: number;
  dir?: 'rtl' | 'ltr';
  type?: string;
}) {
  return (
    <div className="space-y-2">
      <FieldLabel hint={hint}>{label}</FieldLabel>
      <input
        type={type}
        dir={dir}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full min-h-[44px] rounded-xl bg-white border border-[#E2DBD1] px-4 py-2.5 text-sm text-[#24201E] placeholder:text-[#9A9088] focus:outline-none focus:ring-2 focus:ring-[#6E1F2A]/20 focus:border-[#6E1F2A] transition-colors"
      />
    </div>
  );
}

export function IntensitySlider({
  label,
  value,
  onChange,
  tone = 'burgundy',
  lowLabel = 'خیلی کم',
  highLabel = 'بسیار شدید',
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  tone?: 'burgundy' | 'amber';
  lowLabel?: string;
  highLabel?: string;
}) {
  const accentText = tone === 'burgundy' ? 'text-[#6E1F2A]' : 'text-[#9C701B]';
  return (
    <div className="py-4 border-b border-[#E2DBD1] last:border-b-0 space-y-3">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium text-[#24201E]">{label}</span>
        <span className={`text-lg font-semibold tabular-nums ${accentText}`}>
          {value.toLocaleString('fa-IR')} / ۱۰
        </span>
      </div>
      <input
        type="range"
        min={1}
        max={10}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-full h-2 cursor-pointer rounded-lg bg-[#EAE3D9] ${
          tone === 'amber' ? 'range-amber' : ''
        }`}
      />
      <div className="flex items-center justify-between text-xs text-[#665D56]">
        <span>۱ · {lowLabel}</span>
        <span>۱۰ · {highLabel}</span>
      </div>
    </div>
  );
}

export function MultiSelectOptions({
  options,
  selected,
  onToggle,
  tone = 'burgundy',
}: {
  options: string[];
  selected: string[];
  onToggle: (option: string) => void;
  tone?: 'burgundy' | 'amber';
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {options.map((option) => {
        const active = selected.includes(option);
        const activeClasses =
          tone === 'burgundy'
            ? 'bg-[#F3E8E9] border-[#6E1F2A] text-[#571720]'
            : 'bg-[#F8F0DC] border-[#B88625] text-[#6F4F10]';
        return (
          <button
            key={option}
            type="button"
            onClick={() => onToggle(option)}
            className={`min-h-[44px] w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-right text-sm transition-colors cursor-pointer ${
              active
                ? activeClasses
                : 'bg-white border-[#E2DBD1] text-[#24201E] hover:bg-[#FAF7F2]'
            }`}
          >
            <span className="leading-snug">{option}</span>
            <span
              className={`shrink-0 w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                active
                  ? tone === 'burgundy'
                    ? 'bg-[#6E1F2A] border-[#6E1F2A] text-white'
                    : 'bg-[#B88625] border-[#B88625] text-white'
                  : 'border-[#CFC6BA] bg-white'
              }`}
            >
              {active && <Check className="w-3.5 h-3.5" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function CheckRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`min-h-[44px] w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-right text-sm transition-colors cursor-pointer ${
        checked
          ? 'bg-[#F3E8E9]/70 border-[#6E1F2A]/50 text-[#24201E]'
          : 'bg-white border-[#E2DBD1] text-[#24201E] hover:bg-[#FAF7F2]'
      }`}
    >
      <span className="leading-snug">{label}</span>
      <span
        className={`shrink-0 w-5 h-5 rounded-md flex items-center justify-center border ${
          checked ? 'bg-[#6E1F2A] border-[#6E1F2A] text-white' : 'border-[#CFC6BA] bg-white'
        }`}
      >
        {checked && <Check className="w-3.5 h-3.5" />}
      </span>
    </button>
  );
}

export function SingleSelectRow({
  options,
  value,
  onChange,
  tone = 'burgundy',
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (next: string) => void;
  tone?: 'burgundy' | 'amber';
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt.value;
        const activeClass =
          tone === 'burgundy'
            ? 'bg-[#6E1F2A] text-white border-[#6E1F2A]'
            : 'bg-[#B88625] text-white border-[#B88625]';
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`min-h-[40px] px-4 py-2 rounded-xl border text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? activeClass
                : 'bg-white text-[#24201E] border-[#E2DBD1] hover:bg-[#FAF7F2]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
