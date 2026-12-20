'use client';

import React, { useMemo, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { ChevronLeft, HelpCircle } from 'lucide-react';
import { RabtData } from '../../lib/use-rabt';
import { getJuzBounds, getSurahForPage, getTotalPages } from '../../lib/quran-meta';
import { FRESHNESS_LOOK, Freshness, freshnessOf, pagesSpanName, pagesText, range } from '../../lib/hifz-view';
import { globalStore } from '../../lib/store';
import { Card, ScreenTitle, SubtleNumber } from '../ui';

function pct(a: number, b: number) {
  return b ? `${((a / b) * 100).toFixed(2)}%` : '0%';
}

function Bar({ strong, fading, needs, total, className }: { strong: number; fading: number; needs: number; total: number; className: string }) {
  return (
    <span className={clsx('flex overflow-hidden bg-retention-empty', className)}>
      <span className="t-progress-seg bg-retention-strong" style={{ width: pct(strong, total) }} />
      <span className="t-progress-seg bg-retention-fading" style={{ width: pct(fading, total) }} />
      <span className="t-progress-seg bg-retention-needs" style={{ width: pct(needs, total) }} />
    </span>
  );
}

// ---------------------------------------------------------------------------
// My Quran
// ---------------------------------------------------------------------------

export function QuranScreen({
  data,
  onOpenJuz,
  onOpenColors
}: {
  data: RabtData;
  onOpenJuz: (juz: number) => void;
  onOpenColors: () => void;
}) {
  const { profile, retentionMap } = data;
  const totalPages = getTotalPages(profile.mushaf_layout);

  const { totals, rows } = useMemo(() => {
    const count = (from: number, to: number) => {
      const c: Record<Freshness, number> = { strong: 0, fading: 0, needs: 0, none: 0 };
      let st = 0;
      for (let p = from; p <= to; p++) {
        const s = retentionMap.get(p);
        c[freshnessOf(s, profile)]++;
        if (s?.isMemorized && s.stumbled) st++;
      }
      return { ...c, st };
    };
    const all = count(1, totalPages);
    const juzRows = getJuzBounds(profile.mushaf_layout).map(j => {
      const c = count(j.startPage, j.endPage);
      const tot = j.endPage - j.startPage + 1;
      const mem = c.strong + c.fading + c.needs;
      const s1 = getSurahForPage(j.startPage, profile.mushaf_layout).nameEnglish;
      const s2 = getSurahForPage(j.endPage, profile.mushaf_layout).nameEnglish;
      return { ...j, ...c, tot, mem, surahs: s1 === s2 ? s1 : `${s1} – ${s2}` };
    });
    return { totals: all, rows: juzRows };
  }, [retentionMap, profile, totalPages]);

  const mem = totals.strong + totals.fading + totals.needs;

  return (
    <div className="px-5 pt-14 pb-7 flex flex-col gap-[18px]">
      <div className="flex justify-between items-center">
        <ScreenTitle>My Quran</ScreenTitle>
        <button
          type="button"
          onClick={onOpenColors}
          aria-label="What the colours mean"
          className="t-press t-press--icon w-11 h-11 rounded-full border border-line bg-white text-brand flex items-center justify-center"
        >
          <HelpCircle className="w-5 h-5" />
        </button>
      </div>

      <Card className="rounded-3xl p-5 flex flex-col gap-3.5">
        <div className="flex items-baseline gap-2">
          <SubtleNumber value={mem} className="text-[40px] font-bold leading-none" />
          <span className="text-muted">of {totalPages} pages memorized</span>
        </div>
        <Bar strong={totals.strong} fading={totals.fading} needs={totals.needs} total={totalPages} className="h-3 rounded-md" />
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Strong', n: totals.strong, sw: 'bg-retention-strong' },
            { label: 'Fading', n: totals.fading, sw: 'bg-retention-fading' },
            { label: 'Needs revision', n: totals.needs, sw: 'bg-retention-needs' }
          ].map(x => (
            <div key={x.label}>
              <div className="flex items-center gap-1.5 text-xs text-muted">
                <span className={clsx('w-2.5 h-2.5 rounded-[3px]', x.sw)} />
                {x.label}
              </div>
              <div className="font-bold text-[17px]">
                <SubtleNumber value={x.n} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="overflow-hidden">
        {rows.map((jr, i) => (
          <button
            key={jr.juzNumber}
            type="button"
            onClick={() => onOpenJuz(jr.juzNumber)}
            className={clsx('w-full text-left flex items-center gap-3.5 px-4 py-[13px]', i > 0 && 'border-t border-line-soft')}
          >
            <span
              className={clsx(
                'w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0',
                jr.mem === jr.tot ? 'bg-brand text-white' : jr.mem ? 'bg-brand-tint text-brand-dark' : 'bg-well text-muted-faint'
              )}
            >
              {jr.juzNumber}
            </span>
            <span className="flex-1 min-w-0 flex flex-col gap-1.5">
              <span className="flex justify-between gap-2">
                <span className="font-semibold text-sm truncate">{jr.surahs}</span>
                <span className="text-[13px] text-muted shrink-0">{jr.mem === 0 ? 'Not started' : `${jr.mem} of ${jr.tot}`}</span>
              </span>
              <Bar strong={jr.strong} fading={jr.fading} needs={jr.needs} total={jr.tot} className="h-1.5 rounded-[3px]" />
            </span>
            {jr.st > 0 && <span aria-label="Has a stumble" className="w-2 h-2 rounded-full bg-retention-stumble shrink-0" />}
          </button>
        ))}
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// One juz
// ---------------------------------------------------------------------------

export function JuzScreen({
  data,
  juz,
  onBack,
  onOpenPage,
  onLogSelection,
  onToast
}: {
  data: RabtData;
  juz: number;
  onBack: () => void;
  onOpenPage: (page: number) => void;
  onLogSelection: (pages: number[]) => void;
  onToast: (msg: string) => void;
}) {
  const { profile, retentionMap } = data;
  const bound = getJuzBounds(profile.mushaf_layout).find(j => j.juzNumber === juz) ?? getJuzBounds(profile.mushaf_layout)[0];
  const [selectMode, setSelectMode] = useState(false);
  const [selA, setSelA] = useState<number | null>(null);
  const [selB, setSelB] = useState<number | null>(null);

  const lo = selA !== null && selB !== null ? Math.min(selA, selB) : selA;
  const hi = selA !== null && selB !== null ? Math.max(selA, selB) : selA;

  const { groups, memCount } = useMemo(() => {
    const out: { key: number; en: string; ar: string; pages: number[] }[] = [];
    let m = 0;
    for (let p = bound.startPage; p <= bound.endPage; p++) {
      if (retentionMap.get(p)?.isMemorized) m++;
      const su = getSurahForPage(p, profile.mushaf_layout);
      const last = out[out.length - 1];
      if (!last || last.key !== su.number) out.push({ key: su.number, en: su.nameEnglish, ar: su.nameArabic, pages: [p] });
      else last.pages.push(p);
    }
    return { groups: out, memCount: m };
  }, [bound, retentionMap, profile.mushaf_layout]);

  const tot = bound.endPage - bound.startPage + 1;
  const selection = lo !== null && hi !== null ? range(lo, hi) : [];

  // The selection bar keeps its last pages while it slides away.
  const lastSelection = useRef<number[]>(selection);
  if (selection.length > 0) lastSelection.current = selection;
  const barOpen = selectMode && selection.length > 0;
  const shownSelection = barOpen ? selection : lastSelection.current;

  const exitSelect = () => {
    setSelectMode(false);
    setSelA(null);
    setSelB(null);
  };

  return (
    <div className="px-5 pt-12 pb-7 flex flex-col gap-4">
      <button type="button" onClick={onBack} className="self-start flex items-center gap-1 h-11 pr-1 text-brand font-semibold">
        <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
        My Quran
      </button>
      <div className="flex justify-between items-end gap-3">
        <div>
          <ScreenTitle>Juz {bound.juzNumber}</ScreenTitle>
          <div className="text-muted text-sm">
            Pages {bound.startPage}–{bound.endPage} · {memCount === tot ? 'all memorized' : `${memCount} of ${tot} memorized`}
          </div>
        </div>
        <button
          type="button"
          onClick={() => (selectMode ? exitSelect() : setSelectMode(true))}
          className={clsx(
            't-press h-10 px-3.5 rounded-full border text-sm font-semibold shrink-0',
            selectMode ? 'bg-ink text-white border-ink' : 'bg-white text-brand border-line'
          )}
        >
          {selectMode ? 'Done' : 'Select pages'}
        </button>
      </div>
      <div className="t-acc-panel -mt-4" data-open={selectMode} inert={!selectMode}>
        <div className="t-acc-panel-inner pt-4">
        <div className="px-3.5 py-3 rounded-[14px] bg-brand-wash text-brand-ink text-sm">
          {selA === null
            ? 'Tap the first page.'
            : selB === null
              ? 'Now tap the last page, or log just this one.'
              : 'Tap a page to start a new selection.'}
        </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-xs text-muted">
        {(['strong', 'fading', 'needs'] as Freshness[]).map(f => (
          <span key={f} className="flex items-center gap-1.5">
            <span className={clsx('w-3 h-3 rounded', FRESHNESS_LOOK[f].swatch)} />
            {FRESHNESS_LOOK[f].status.replace(', revise soon', '')}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded border-[1.5px] border-dashed border-[#B5B7C8]" />
          Not yet
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-retention-stumble" />
          Stumbled
        </span>
      </div>

      {groups.map(g => (
        <div key={`${g.key}-${g.pages[0]}`} className="flex flex-col gap-2.5">
          <div className="flex justify-between items-baseline pt-1.5">
            <span className="font-bold text-[15px]">{g.en}</span>
            <span className="font-arabic text-xl text-brand">{g.ar}</span>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {g.pages.map(p => {
              const s = retentionMap.get(p);
              const f = freshnessOf(s, profile);
              const inSel = selectMode && lo !== null && hi !== null && p >= lo && p <= hi;
              return (
                <button
                  key={p}
                  type="button"
                  aria-label={`Page ${p}, ${FRESHNESS_LOOK[f].label}${s?.stumbled && s.isMemorized ? ', stumbled' : ''}`}
                  aria-pressed={selectMode ? inSel : undefined}
                  onClick={() => {
                    if (!selectMode) return onOpenPage(p);
                    if (selA === null || selB !== null) {
                      setSelA(p);
                      setSelB(null);
                    } else setSelB(p);
                  }}
                  className={clsx(
                    't-press relative h-[54px] rounded-[14px] font-semibold text-[15px]',
                    FRESHNESS_LOOK[f].tile,
                    inSel && 'ring-2 ring-ink ring-offset-[3px] ring-offset-paper'
                  )}
                >
                  {p}
                  {s?.isMemorized && s.stumbled && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-retention-stumble border-[1.5px] border-white" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {memCount < tot && (
        <button
          type="button"
          onClick={async () => {
            await globalStore.toggleMemorizedPages(range(bound.startPage, bound.endPage), true);
            onToast(`Juz ${bound.juzNumber} marked as memorized.`);
          }}
          className="t-press mt-2 h-12 rounded-[14px] border border-dashed border-[#B5B7C8] text-muted-strong font-semibold"
        >
          Mark the whole juz as memorized
        </button>
      )}
      {selection.length > 0 && <div className="h-[90px]" />}

      {/* Toast open / close: the selection bar rises in when pages are picked. */}
      <div className="fixed left-1/2 -translate-x-1/2 bottom-[90px] z-40 w-[calc(100%-24px)] max-w-[488px] pointer-events-none">
        <div
          inert={!barOpen}
          aria-hidden={!barOpen}
          className={clsx(
            't-toast rounded-[20px] bg-ink text-white py-3 pr-3 pl-[18px] flex items-center gap-3 shadow-modal',
            barOpen && 'is-open'
          )}
        >
          <span className="flex-1 flex flex-col min-w-0">
            <span className="font-bold">{shownSelection.length ? pagesText(shownSelection) : ''}</span>
            <span className="text-[13px] text-[#B8C4E6] truncate">
              {shownSelection.length ? pagesSpanName(shownSelection, profile) : ''}
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              onLogSelection(selection);
              exitSelect();
            }}
            className="t-press h-11 px-[18px] rounded-[14px] bg-white text-brand-dark font-bold shrink-0"
          >
            Log these
          </button>
        </div>
      </div>
    </div>
  );
}
