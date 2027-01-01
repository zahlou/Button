import React, { useState } from 'react';
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { JOURNAL_TYPE_LABELS } from '../data/constants';
import { formatJalaliDateTime } from '../lib/jalali';
import type { JournalEntry, JournalEntryType } from '../lib/types';
import { CheckRow, SingleSelectRow, TextAreaField, TextInputField } from './FormPrimitives';

interface JournalViewProps {
  entries: JournalEntry[];
  onSaveEntry: (params: {
    id: string | null;
    title: string;
    content: string;
    entryType: JournalEntryType;
    moodTag: string;
    aiAuthorized: boolean;
  }) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
}

export function JournalView({ entries, onSaveEntry, onDeleteEntry }: JournalViewProps) {
  const [editing, setEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [entryType, setEntryType] = useState<JournalEntryType>('free');
  const [moodTag, setMoodTag] = useState('');
  const [aiAuthorized, setAiAuthorized] = useState(false);
  const [busy, setBusy] = useState(false);

  const openNew = () => {
    setEditId(null);
    setTitle('');
    setContent('');
    setEntryType('free');
    setMoodTag('');
    setAiAuthorized(false);
    setEditing(true);
  };

  const openEdit = (entry: JournalEntry) => {
    setEditId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setEntryType(entry.entryType);
    setMoodTag(entry.moodTag);
    setAiAuthorized(entry.aiAuthorized);
    setEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !title.trim()) return;
    try {
      setBusy(true);
      await onSaveEntry({
        id: editId,
        title: title.trim() || 'یادداشت بدون عنوان',
        content: content.trim(),
        entryType,
        moodTag: moodTag.trim(),
        aiAuthorized,
      });
      setEditing(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-gentle">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#24201E]">دفتر شخصی من</h1>
          <p className="text-sm text-[#665D56] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#6E1F2A]" />
            <span>این بخش کاملاً خصوصی است و حتی در سطح پایگاه داده برای طرف مقابل قابل دسترسی نیست.</span>
          </p>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={openNew}
            className="min-h-[44px] px-5 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] cursor-pointer flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>یادداشت جدید</span>
          </button>
        )}
      </div>

      {editing ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-[#E2DBD1] p-6 sm:p-8 space-y-5"
        >
          <TextInputField
            label="عنوان"
            value={title}
            onChange={setTitle}
            placeholder="مثلاً: فکرم بعد از گفت‌وگوی امروز"
          />

          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#24201E]">نوع نوشته</span>
            <SingleSelectRow
              value={entryType}
              onChange={(v) => setEntryType(v as JournalEntryType)}
              options={(Object.keys(JOURNAL_TYPE_LABELS) as JournalEntryType[]).map((k) => ({
                value: k,
                label: JOURNAL_TYPE_LABELS[k],
              }))}
            />
          </div>

          <TextAreaField
            label="نوشته‌ی خصوصی من"
            value={content}
            onChange={setContent}
            rows={8}
            maxLength={10000}
            placeholder="آزاد بنویس… هیچ‌کس جز خودت اینجا رو نمی‌بینه."
          />

          <TextInputField
            label="حال‌وهوای این لحظه (اختیاری)"
            value={moodTag}
            onChange={setMoodTag}
            maxLength={60}
            placeholder="مثلاً: خسته ولی آروم‌تر"
          />

          <CheckRow
            label="اجازه‌ی صریح برای استفاده از این تک‌یادداشت توسط هوش مصنوعی (پیش‌فرض: غیرمجاز)"
            checked={aiAuthorized}
            onChange={setAiAuthorized}
          />

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] px-6 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium hover:bg-[#571720] cursor-pointer disabled:opacity-60"
            >
              {busy ? 'در حال ذخیره…' : 'ذخیره در دفتر شخصی'}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-[44px] px-5 rounded-xl border border-[#E2DBD1] bg-white text-sm text-[#24201E] cursor-pointer"
            >
              انصراف
            </button>
          </div>
        </form>
      ) : entries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2DBD1] p-10 text-center space-y-3">
          <p className="text-base font-medium text-[#24201E]">هنوز یادداشتی ننوشته‌ای</p>
          <p className="text-xs text-[#665D56] max-w-md mx-auto leading-relaxed">
            اینجا جایی برای نامه‌های ارسال‌نشده، مشاهده‌های شخصی و نوشتن بدون نگرانی از قضاوت
            است.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="bg-white rounded-2xl border border-[#E2DBD1] p-6 space-y-3"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-[#665D56]">
                    <span>{JOURNAL_TYPE_LABELS[entry.entryType]}</span>
                    {entry.moodTag && (
                      <>
                        <span className="mx-2">·</span>
                        <span>{entry.moodTag}</span>
                      </>
                    )}
                    <span className="mx-2">·</span>
                    <span>{formatJalaliDateTime(entry.createdAt)}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-[#24201E]">{entry.title}</h2>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#665D56] hover:text-[#24201E] hover:bg-[#FAF7F2] cursor-pointer"
                    aria-label="ویرایش"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteEntry(entry.id)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#665D56] hover:text-[#8C202E] hover:bg-[#F3E8E9] cursor-pointer"
                    aria-label="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-[#24201E] whitespace-pre-line leading-relaxed">
                {entry.content}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
