'use client';

import React, { useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Search, Share2 } from 'lucide-react';
import { RabtData } from '../../lib/use-rabt';
import { SessionType } from '../../lib/types';
import { globalStore } from '../../lib/store';
import {
  SESSION_TYPE_COPY,
  computeHeatmap,
  dayKey,
  journalDayLabel,
  pagesSpanName,
  pagesText,
  splitTagsFromNote,
  tagLabel,
  timeText
} from '../../lib/hifz-view';
import { TYPE_ICON } from '../sheets/LogSheet';
import { Card, ScreenTitle, Segmented, SubtleNumber } from '../ui';

type Filter = 'all' | SessionType;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'revise', label: SESSION_TYPE_COPY.revise.filter },
  { id: 'memorize', label: SESSION_TYPE_COPY.memorize.filter },
  { id: 'recite', label: SESSION_TYPE_COPY.recite.filter }
];

function heatColor(n: number | null) {
  if (n === null) return 'bg-transparent';
  if (n === 0) return 'bg-[#E6E5EC]';
  if (n < 5) return 'bg-[#C3CEEC]';
  if (n < 10) return 'bg-[#6F86C6]';
  return 'bg-brand';
}

export function JournalScreen({
  data,
  onShare,
  onToast
}: {
  data: RabtData;
  onShare: () => void;
  onToast: (msg: string) => void;
}) {
  const { sessions, sessionPagesById, profile } = data;
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  // List row exit: the deleted entry fades and lifts, then its slot folds, then it is removed.
  const [removingId, setRemovingId] = useState<string | null>(null);

  const removeEntry = (id: string) => {
    setRemovingId(id);
    // --rows-exit + --rows-collapse + a little slack
    setTimeout(async () => {
      await globalStore.deleteSession(id);
      setOpenId(null);
      setConfirmId(null);
      setRemovingId(null);
      onToast('Entry deleted.');
    }, 390);
  };

  const heat = useMemo(() => computeHeatmap(sessions, sessionPagesById, profile, 16), [sessions, sessionPagesById, profile]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...sessions]
      .filter(s => filter === 'all' || s.type === filter)
      .filter(s => {
        if (!q) return true;
        const pages = (sessionPagesById.get(s.id) || []).map(p => p.page_number);
        if (/^\d+$/.test(q)) return pages.includes(Number(q));
        const { tags, text } = splitTagsFromNote(s.notes);
        const hay = [text, ...tags.map(tagLabel), pagesSpanName(pages, profile), SESSION_TYPE_COPY[s.type].verb]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime());
    const out: { key: string; label: string; items: typeof sorted }[] = [];
    sorted.forEach(s => {
      const key = dayKey(s.logged_at, profile);
      const last = out[out.length - 1];
      if (!last || last.key !== key) out.push({ key, label: journalDayLabel(s.logged_at, profile), items: [s] });
      else last.items.push(s);
    });
    return out;
  }, [sessions, sessionPagesById, profile, filter, query]);

  // Columns of 7 days, oldest week first.
  const columns: (number | null)[][] = [];
  for (let i = 0; i < heat.cells.length; i += 7) columns.push(heat.cells.slice(i, i + 7));

  return (
    <div className="px-5 pt-14 pb-7 flex flex-col gap-[18px]">
      <div className="flex justify-between items-center">
        <ScreenTitle>Journal</ScreenTitle>
        <button
          type="button"
          onClick={onShare}
          className="t-press h-11 px-4 rounded-full border border-line bg-white text-brand font-semibold text-sm flex items-center gap-2"
        >
          <Share2 className="w-4 h-4" />
          Share
        </button>
      </div>

      <Card className="rounded-3xl p-[18px] flex flex-col gap-3">
        <div className="flex justify-between items-baseline">
          <span className="font-bold">Last 16 weeks</span>
          <span className="text-[13px] text-muted">
            <SubtleNumber value={heat.activeDays} /> {heat.activeDays === 1 ? 'day' : 'days'} with practice
          </span>
        </div>
        <div className="flex gap-[5px] justify-between overflow-x-auto no-scrollbar" aria-hidden="true">
          {columns.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-[5px]">
              {col.map((n, ri) => (
                <span key={ri} className={clsx('w-3.5 h-3.5 rounded-[4px]', heatColor(n))} />
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-end gap-1.5 text-xs text-muted">
          Less
          {[0, 2, 7, 12].map(n => (
            <span key={n} className={clsx('w-3 h-3 rounded-[3px]', heatColor(n))} />
          ))}
          More
        </div>
      </Card>

      <Segmented<Filter>
        className="!rounded-full"
        itemClassName="!rounded-full !h-9 !text-sm"
        options={FILTERS.map(f => ({ value: f.id, label: f.label }))}
        value={filter}
        onChange={setFilter}
        pillClassName="!rounded-full bg-ink"
        activeTextClassName="text-white"
      />

      <label className="relative block">
        <span className="sr-only">Search by page or note</span>
        <Search className="w-4 h-4 text-muted-faint absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search a page number or a note"
          className="w-full h-11 rounded-[14px] border border-line-field bg-white pl-10 pr-3 text-[15px] outline-none focus:border-brand"
        />
      </label>

      {groups.length === 0 && (
        <div className="text-center text-muted py-8">
          {sessions.length === 0 ? 'Nothing logged yet. Tap + to log your first session.' : 'Nothing logged of this kind yet.'}
        </div>
      )}

      {groups.map(g => (
        <div key={g.key} className="flex flex-col gap-2">
          <div className="text-[13px] font-semibold text-muted pl-1">{g.label}</div>
          <Card className="overflow-hidden">
            {g.items.map((s, i) => {
              const pages = (sessionPagesById.get(s.id) || []).map(p => p.page_number).sort((a, b) => a - b);
              const stumbles = (sessionPagesById.get(s.id) || []).filter(p => p.stumbled).length;
              const { tags, text } = splitTagsFromNote(s.notes);
              const look = TYPE_ICON[s.type];
              const open = openId === s.id;
              return (
                <div key={s.id} className="t-row" data-state={removingId === s.id ? 'closed' : 'open'}>
                  <div className="t-row-clip">
                  <div className={clsx('t-row-inner t-acc', i > 0 && 'border-t border-line-soft')} data-open={open}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenId(open ? null : s.id);
                      setConfirmId(null);
                    }}
                    aria-expanded={open}
                    className="w-full text-left flex items-center gap-3 px-4 py-3.5"
                  >
                    <span className={clsx('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', look.bg, look.fg)}>
                      {look.icon}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold truncate">
                        {SESSION_TYPE_COPY[s.type].verb} {pages.length ? pagesSpanName(pages, profile) : ''}
                      </span>
                      <span className="block text-[13px] text-muted">
                        {pages.length ? pagesText(pages) : 'No pages'}
                        {stumbles > 0 && (
                          <span className="text-retention-stumble"> · {stumbles} {stumbles === 1 ? 'stumble' : 'stumbles'}</span>
                        )}
                        {' · '}
                        {timeText(s.logged_at)}
                      </span>
                    </span>
                  </button>
                  <div className="t-acc-panel" inert={!open}>
                    <div className="t-acc-panel-inner px-4 pb-4 pl-[68px] flex flex-col gap-2.5">
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {tags.map(t => (
                            <span key={t} className="px-2.5 py-1 rounded-full bg-coral-bg text-retention-stumble text-xs font-semibold">
                              {tagLabel(t)}
                            </span>
                          ))}
                        </div>
                      )}
                      {text && <p className="text-sm italic text-muted-strong">“{text}”</p>}
                      {confirmId === s.id ? (
                        <div className="flex items-center gap-3 text-sm">
                          <span className="font-semibold">Delete this entry?</span>
                          <button
                            type="button"
                            className="t-press h-9 px-3 rounded-[10px] bg-danger text-white font-semibold disabled:opacity-60"
                            disabled={removingId !== null}
                            onClick={() => removeEntry(s.id)}
                          >
                            Delete
                          </button>
                          <button type="button" className="h-9 px-3 text-muted-strong font-semibold" onClick={() => setConfirmId(null)}>
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(s.id)}
                          className="self-start h-9 text-sm font-semibold text-danger"
                        >
                          Delete entry
                        </button>
                      )}
                    </div>
                  </div>
                  </div>
                  </div>
                </div>
              );
            })}
          </Card>
        </div>
      ))}
    </div>
  );
}
