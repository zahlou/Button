import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { HAPPINESS_CATEGORIES, HAPPINESS_EXAMPLES, PERSONA_LABELS } from '../data/constants';
import type { HappinessCategory, HappinessItem, MemberProfile, Persona } from '../lib/types';

interface HappinessViewProps {
  items: HappinessItem[];
  member: MemberProfile;
  onSaveItem: (params: {
    id: string | null;
    title: string;
    note: string;
    category: HappinessCategory;
  }) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

const STILL_LIFE_IMG = '/src/assets/images/quiet_comfort_stilllife_1798831655053.jpg';

export function HappinessView({
  items,
  member,
  onSaveItem,
  onDeleteItem,
}: HappinessViewProps) {
  const [selectedTab, setSelectedTab] = useState<Persona>(member.persona);
  const [editing, setEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<HappinessCategory>('relaxing');
  const [busy, setBusy] = useState(false);

  const visibleItems = items.filter((i) => i.persona === selectedTab);
  const isOwnTab = selectedTab === member.persona;

  const openNew = (presetTitle = '') => {
    setEditId(null);
    setTitle(presetTitle);
    setNote('');
    setCategory('relaxing');
    setEditing(true);
  };

  const openEdit = (item: HappinessItem) => {
    setEditId(item.id);
    setTitle(item.title);
    setNote(item.note);
    setCategory(item.category);
    setEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      setBusy(true);
      await onSaveItem({ id: editId, title: title.trim(), note: note.trim(), category });
      setEditing(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-gentle">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-3">
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#24201E]">
            چیزهایی که حالم رو خوب می‌کنن
          </h1>
          <p className="text-sm text-[#665D56] leading-relaxed">
            این فهرست قرار نیست تبدیل به وظیفه یا توقع از طرف مقابل بشه. هر کسی می‌تونه
            چیزهایی رو بنویسه که به‌تنهایی، با دوست‌ها، با خانواده یا همراه شریک عاطفی حالش
            رو بهتر می‌کنن.
          </p>
          <div className="flex items-center gap-2 pt-2">
            {(['zahra', 'reza'] as Persona[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setSelectedTab(p);
                  setEditing(false);
                }}
                className={`min-h-[42px] px-5 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                  selectedTab === p
                    ? 'bg-[#6E1F2A] text-white border-[#6E1F2A]'
                    : 'bg-white text-[#24201E] border-[#E2DBD1] hover:bg-[#FAF7F2]'
                }`}
              >
                فهرست {PERSONA_LABELS[p]}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#E2DBD1] bg-white min-h-[180px]">
          <img
            src={STILL_LIFE_IMG}
            alt="فنجان چای، دفترچه‌ی باز و خودنویس روی میز چوبی در نور آرام"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover aspect-[4/3]"
          />
        </div>
      </section>

      {isOwnTab && !editing && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-[#24201E]">افزودن مورد جدید</h2>
            <button
              type="button"
              onClick={() => openNew()}
              className="min-h-[42px] px-4 rounded-xl bg-[#6E1F2A] text-white text-xs font-medium hover:bg-[#571720] cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>مورد دلخواه</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {HAPPINESS_EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => openNew(ex)}
                className="text-xs px-3 py-1.5 rounded-lg bg-white border border-[#E2DBD1] text-[#665D56] hover:text-[#24201E] hover:border-[#C9BEB0] cursor-pointer"
              >
                + {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {editing && isOwnTab && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-[#E2DBD1] p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#24201E]">عنوان</label>
              <input
                type="text"
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً: پیاده‌روی عصرگاهی"
                className="w-full min-h-[44px] rounded-xl bg-white border border-[#E2DBD1] px-4 text-sm focus:outline-none focus:border-[#6E1F2A]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[#24201E]">دسته‌بندی</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as HappinessCategory)}
                className="w-full min-h-[44px] rounded-xl bg-white border border-[#E2DBD1] px-4 text-sm focus:outline-none focus:border-[#6E1F2A]"
              >
                {HAPPINESS_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-[#24201E]">یادداشت کوتاه (اختیاری)</label>
            <textarea
              rows={2}
              maxLength={600}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl bg-white border border-[#E2DBD1] px-4 py-2.5 text-sm focus:outline-none focus:border-[#6E1F2A]"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={busy}
              className="min-h-[42px] px-5 rounded-xl bg-[#6E1F2A] text-white text-sm font-medium cursor-pointer"
            >
              ذخیره
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-[42px] px-5 rounded-xl border border-[#E2DBD1] text-sm cursor-pointer"
            >
              انصراف
            </button>
          </div>
        </form>
      )}

      {/* Categorized list */}
      {visibleItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E2DBD1] p-10 text-center text-sm text-[#665D56]">
          هنوز موردی در فهرست {PERSONA_LABELS[selectedTab]} ثبت نشده است.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HAPPINESS_CATEGORIES.map((cat) => {
            const catItems = visibleItems.filter((i) => i.category === cat.key);
            if (catItems.length === 0) return null;
            return (
              <div
                key={cat.key}
                className="bg-white rounded-2xl border border-[#E2DBD1] p-5 space-y-3"
              >
                <h3 className="text-sm font-semibold text-[#6E1F2A]">{cat.label}</h3>
                <div className="divide-y divide-[#EFE9E0]">
                  {catItems.map((item) => (
                    <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-[#24201E]">{item.title}</p>
                        {item.note && <p className="text-xs text-[#665D56]">{item.note}</p>}
                      </div>
                      {isOwnTab && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="p-1.5 text-[#665D56] hover:text-[#24201E] cursor-pointer"
                            aria-label="ویرایش"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteItem(item.id)}
                            className="p-1.5 text-[#665D56] hover:text-[#8C202E] cursor-pointer"
                            aria-label="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
