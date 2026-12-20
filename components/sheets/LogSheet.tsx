'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Mic, Repeat, Sprout } from 'lucide-react';
import { MemorizedPage, Profile, SessionType } from '../../lib/types';
import { globalStore } from '../../lib/store';
import { getJuzBounds, getTotalPages } from '../../lib/quran-meta';
import {
  MISTAKE_TAGS,
  SESSION_TYPE_COPY,
  SurahProgress,
  TodayPlan,
  isContiguous,
  pagesSpanName,
  pagesText,
  range,
  surahNameAt,
  surahProgress
} from '../../lib/hifz-view';
import { PrimaryButton, Segmented, Sheet, SheetHeader, Stepper } from '../ui';

export interface LogDraft {
  type: SessionType;
  step: 1 | 2 | 3;
  pages: number[];
  /** Replaces "What did you do?" / "How did it go?" when the sheet was opened for something specific. */
  title?: string;
}

export const TYPE_ICON: Record<SessionType, { icon: React.ReactNode; bg: string; fg: string }> = {
  revise: { icon: <Repeat className="w-5 h-5" />, bg: 'bg-brand-tint', fg: 'text-brand' },
  memorize: { icon: <Sprout className="w-5 h-5" />, bg: 'bg-coral-bg', fg: 'text-coral-deep' },
  recite: { icon: <Mic className="w-5 h-5" />, bg: 'bg-navy-bg', fg: 'text-navy-ink' }
};

interface LogSheetProps {
  draft: LogDraft | null;
  profile: Profile;
  plan: TodayPlan | null;
  nextPage: number | null;
  /** Pages marked memorized, used to narrow the surah list to what fits the practice type. */
  memorized: MemorizedPage[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function LogSheet({ draft, profile, plan, nextPage, memorized, onClose, onSaved }: LogSheetProps) {
  const [d, setD] = useState<LogDraft | null>(draft);
  const [marks, setMarks] = useState<Record<number, boolean>>({});
  const [tags, setTags] = useState<Record<number, string[]>>({});
  const [note, setNote] = useState('');
  const [surahPick, setSurahPick] = useState('');
  const [saving, setSaving] = useState(false);
  // Page side-by-side: which way the last step change went. null = no move yet, so the
  // first step comes in with the sheet and doesn't slide on its own.
  const [stepDir, setStepDir] = useState<'forward' | 'back' | null>(null);

  useEffect(() => {
    setD(draft);
    setStepDir(null);
    setMarks({});
    setTags({});
    setNote('');
    setSurahPick('');
    setSaving(false);
  }, [draft]);

  const total = getTotalPages(profile.mushaf_layout);
  const progress = useMemo(
    () => surahProgress(new Set(memorized.map(m => m.page_number)), profile),
    [memorized, profile]
  );
  const lastJuz = useMemo(() => {
    const b = getJuzBounds(profile.mushaf_layout);
    return b[b.length - 1];
  }, [profile.mushaf_layout]);

  if (!d) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;

  const sorted = [...d.pages].sort((a, b) => a - b);
  const from = sorted[0] ?? 1;
  const to = sorted[sorted.length - 1] ?? from;
  const upd = (patch: Partial<LogDraft>) => {
    if (patch.step && patch.step !== d.step) setStepDir(patch.step > d.step ? 'forward' : 'back');
    setD({ ...d, ...patch });
  };
  const setRange = (a: number, b: number) => {
    const lo = Math.max(1, Math.min(total, a));
    const hi = Math.max(1, Math.min(total, b));
    upd({ pages: range(Math.min(lo, hi), Math.max(lo, hi)) });
  };

  const typeCopy = SESSION_TYPE_COPY[d.type];
  const stumbledPages = sorted.filter(p => marks[p]);
  const span = pagesSpanName(sorted, profile);

  const headings: Record<1 | 2 | 3, { h: string; sub: string }> = {
    1: { h: d.title || 'What did you do?', sub: d.title ? 'Choose what kind of practice this was' : 'Choose one' },
    2: { h: 'Which pages?', sub: typeCopy.label },
    3: { h: d.title || 'How did it go?', sub: `${span} · ${pagesText(sorted).toLowerCase()}` }
  };

  // Revision lists surahs with memorized pages; new memorization lists surahs not finished yet.
  const surahOptions: SurahProgress[] =
    d.type === 'revise'
      ? progress.filter(s => s.status !== 'not_started')
      : d.type === 'memorize'
        ? progress.filter(s => s.status !== 'memorized')
        : progress;
  const surahLabel = (s: SurahProgress) => {
    const base = `${s.number}. ${s.nameEnglish}`;
    if (s.status === 'partial') {
      const all = s.memorizedPages.length + s.remainingPages.length;
      if (d.type === 'revise') return `${base} (${s.memorizedPages.length} of ${all} pages memorized)`;
      if (d.type === 'memorize') return `${base} (${s.remainingPages.length} of ${all} pages left)`;
    }
    return `${base} (p. ${s.startPage})`;
  };
  // Picking a surah selects only the pages that fit: memorized ones to revise, the rest to memorize.
  const surahPages = (s: SurahProgress) =>
    d.type === 'revise' ? s.memorizedPages : d.type === 'memorize' ? s.remainingPages : range(s.startPage, s.endPage);
  const emptySurahNote =
    d.type === 'revise'
      ? 'Surahs show here once you have memorized some of their pages. You can still set the pages below.'
      : "You've memorized every surah, Masha'Allah. You can still set the pages below.";

  const quick: { label: string; pages: number[] }[] = [];
  if (d.type === 'memorize') {
    if (nextPage) quick.push({ label: `Next page: ${nextPage}`, pages: [nextPage] });
  } else {
    if (plan) {
      const label = isContiguous(plan.pages)
        ? `Today's plan: ${plan.pages[0]}–${plan.pages[plan.pages.length - 1]}`
        : "Today's plan";
      quick.push({ label, pages: plan.pages });
    }
    quick.push({ label: `Juz ${lastJuz.juzNumber}`, pages: range(lastJuz.startPage, lastJuz.endPage) });
  }

  const save = async () => {
    if (saving || sorted.length === 0) return;
    setSaving(true);
    const tagIds: string[] = [];
    stumbledPages.forEach(p => (tags[p] || []).forEach(t => !tagIds.includes(t) && tagIds.push(t)));
    // Same note format the app already used, so older entries and new ones read alike.
    let notes = note.trim();
    if (tagIds.length) notes = notes ? `[Tags: ${tagIds.join(', ')}] ${notes}` : `[Tags: ${tagIds.join(', ')}]`;
    try {
      await globalStore.logSession(d.type, sorted, stumbledPages, notes);
      const n = sorted.length;
      const msg =
        d.type === 'memorize'
          ? `Masha'Allah, ${n} new ${n === 1 ? 'page' : 'pages'} saved.`
          : d.type === 'recite'
            ? 'Recitation saved. Barakallahu feek.'
            : 'Saved. May Allah make it firm in your heart.';
      onSaved(msg);
    } finally {
      setSaving(false);
    }
  };

  const n = sorted.length;
  const stCount = stumbledPages.length;

  return (
    <Sheet open onClose={onClose} labelledBy="log-sheet-title">
      <SheetHeader
        id="log-sheet-title"
        title={headings[d.step].h}
        subtitle={headings[d.step].sub}
        onBack={d.step > 1 ? () => upd({ step: (d.step - 1) as 1 | 2 }) : undefined}
        onClose={onClose}
      />

      {d.step === 1 && (
        <div key={1} className={clsx('flex flex-col gap-2.5 mt-3.5', stepDir && 't-page')} data-dir={stepDir ?? undefined}>
          {(['revise', 'memorize', 'recite'] as SessionType[]).map(t => {
            const c = SESSION_TYPE_COPY[t];
            const ic = TYPE_ICON[t];
            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  if (t !== d.type) setSurahPick('');
                  setStepDir('forward');
                  setD({
                    ...d,
                    type: t,
                    step: 2,
                    pages: t === 'memorize' && !d.title && nextPage ? [nextPage] : d.pages
                  });
                }}
                className={clsx(
                  't-press text-left flex items-center gap-3.5 p-4 rounded-[18px] border-2 bg-white',
                  d.type === t && d.title ? 'border-brand' : 'border-line'
                )}
              >
                <span className={clsx('w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0', ic.bg, ic.fg)}>
                  {ic.icon}
                </span>
                <span className="flex-1 flex flex-col">
                  <span className="flex justify-between gap-2 items-baseline">
                    <span className="font-bold text-base">{c.label}</span>
                    <span className="font-arabic text-lg text-brand">{c.ar}</span>
                  </span>
                  <span className="text-[13px] text-muted">{c.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {d.step === 2 && (
        <div key={2} className={clsx('flex flex-col gap-4 mt-3.5', stepDir && 't-page')} data-dir={stepDir ?? undefined}>
          {quick.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {quick.map(q => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => upd({ pages: q.pages })}
                  className="t-press h-[38px] px-3.5 rounded-full border border-brand-line bg-brand-wash text-brand-dark text-sm font-semibold"
                >
                  {q.label}
                </button>
              ))}
            </div>
          )}
          {surahOptions.length > 0 ? (
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted-strong">
              Pick a surah
              <select
                value={surahPick}
                onChange={e => {
                  const v = parseInt(e.target.value, 10);
                  setSurahPick(e.target.value);
                  const su = surahOptions.find(s => s.number === v);
                  const pages = su ? surahPages(su) : [];
                  if (pages.length) upd({ pages });
                }}
                className="h-12 rounded-[14px] border border-line-field bg-white text-[15px] font-normal text-ink px-3"
              >
                <option value="">Choose…</option>
                {surahOptions.map(s => (
                  <option key={s.number} value={s.number}>
                    {surahLabel(s)}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="m-0 px-4 py-3.5 rounded-2xl bg-white border border-line text-sm text-muted-strong">
              {emptySurahNote}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[18px] bg-white border border-line p-3 flex flex-col items-center gap-2">
              <span className="text-[13px] font-semibold text-muted">From page</span>
              <Stepper
                value={from}
                valueClassName="text-[26px] min-w-[48px]"
                downLabel="Earlier from page"
                upLabel="Later from page"
                onDown={() => setRange(from - 1, to)}
                onUp={() => setRange(from + 1, Math.max(to, from + 1))}
              />
            </div>
            <div className="rounded-[18px] bg-white border border-line p-3 flex flex-col items-center gap-2">
              <span className="text-[13px] font-semibold text-muted">To page</span>
              <Stepper
                value={to}
                valueClassName="text-[26px] min-w-[48px]"
                downLabel="Earlier to page"
                upLabel="Later to page"
                onDown={() => setRange(from, Math.max(from, to - 1))}
                onUp={() => setRange(from, to + 1)}
              />
            </div>
          </div>
          <div className="px-4 py-3.5 rounded-2xl bg-brand-wash text-brand-ink text-sm">
            {span}, {pagesText(sorted).toLowerCase()} ({n} {n === 1 ? 'page' : 'pages'})
          </div>
          <PrimaryButton onClick={() => upd({ step: 3 })} disabled={n === 0}>
            Next
          </PrimaryButton>
        </div>
      )}

      {d.step === 3 && (
        <div key={3} className={clsx('flex flex-col gap-3.5 mt-3.5', stepDir && 't-page')} data-dir={stepDir ?? undefined}>
          <p className="m-0 text-sm text-muted-strong">
            {d.type === 'memorize'
              ? 'Mark any page that is still shaky. Everything else counts as memorized.'
              : 'Everything counts as smooth unless you mark a stumble. Stumbled pages come back first in your plan.'}
          </p>
          <div className="rounded-[18px] bg-white border border-line overflow-hidden">
            {sorted.map((p, i) => {
              const st = !!marks[p];
              const mine = tags[p] || [];
              return (
                <div
                  key={p}
                  className={clsx('py-2.5 pl-4 pr-3 flex flex-col gap-2.5', i > 0 && 'border-t border-line-soft')}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex-1 flex flex-col min-w-0">
                      <span className="font-semibold">Page {p}</span>
                      <span className="text-xs text-muted truncate">{surahNameAt(p, profile)}</span>
                    </span>
                    <Segmented<'smooth' | 'stumbled'>
                      className="w-[176px] shrink-0 !gap-[3px] !p-[3px]"
                      itemClassName="!h-9"
                      options={[
                        { value: 'smooth', label: 'Smooth' },
                        { value: 'stumbled', label: 'Stumbled' }
                      ]}
                      value={st ? 'stumbled' : 'smooth'}
                      onChange={v => setMarks({ ...marks, [p]: v === 'stumbled' })}
                      pillClassName={st ? 'bg-retention-stumble' : 'bg-white shadow-subtle'}
                      activeTextClassName={st ? 'text-white' : 'text-brand-dark'}
                    />
                  </div>
                  <div className="t-acc-panel -mt-2.5" data-open={st} inert={!st}>
                    <div className="t-acc-panel-inner flex flex-col gap-1.5 pt-2.5">
                      <span className="text-xs text-muted">What happened? (optional)</span>
                      <div className="flex flex-wrap gap-1.5">
                        {MISTAKE_TAGS.map(tg => {
                          const on = mine.includes(tg.id);
                          return (
                            <button
                              key={tg.id}
                              type="button"
                              aria-pressed={on}
                              onClick={() =>
                                setTags({
                                  ...tags,
                                  [p]: on ? mine.filter(x => x !== tg.id) : [...mine, tg.id]
                                })
                              }
                              className={clsx(
                                't-press h-8 px-3 rounded-full border text-[13px] font-medium',
                                on
                                  ? 'border-retention-stumble bg-coral-bg text-coral-ink'
                                  : 'border-line-field bg-white text-muted-strong'
                              )}
                            >
                              {tg.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted-strong">
            Note (optional)
            <textarea
              value={note}
              onChange={e => setNote(e.target.value)}
              rows={2}
              placeholder="e.g. hesitated at the start of verse 14"
              className="rounded-[14px] border border-line-field bg-white px-3.5 py-3 text-[15px] font-normal text-ink resize-none"
            />
          </label>
          <PrimaryButton onClick={save} disabled={saving || n === 0}>
            {saving ? 'Saving…' : stCount > 0 ? `Save (${stCount} ${stCount === 1 ? 'stumble' : 'stumbles'})` : 'Save'}
          </PrimaryButton>
        </div>
      )}
    </Sheet>
  );
}
