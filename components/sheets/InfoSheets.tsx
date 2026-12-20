'use client';

import React, { useRef, useState } from 'react';
import { clsx } from 'clsx';
import { PageRetentionState, Profile, ActivityStreak, SessionType } from '../../lib/types';
import {
  FRESHNESS_LOOK,
  daysText,
  freshnessOf,
  strengthLabel,
  streakText,
  surahArabicAt,
  whereText
} from '../../lib/hifz-view';
import { getTotalPages } from '../../lib/quran-meta';
import { globalStore } from '../../lib/store';
import { PrimaryButton, SecondaryButton, Sheet, SheetHeader } from '../ui';

// ---------------------------------------------------------------------------
// Page detail
// ---------------------------------------------------------------------------

export function PageSheet({
  page,
  profile,
  onClose,
  onLogRevision,
  onToast
}: {
  page: PageRetentionState | null;
  profile: Profile;
  onClose: () => void;
  onLogRevision: (page: number) => void;
  onToast: (msg: string) => void;
}) {
  // Rendered closed (not unmounted) so the sheet can slide away with its last content.
  if (!page) return <Sheet open={false} onClose={onClose}>{null}</Sheet>;
  const f = freshnessOf(page, profile);
  const look = FRESHNESS_LOOK[f];
  const n = page.pageNumber;

  return (
    <Sheet open onClose={onClose} labelledBy="page-sheet-title">
      <div className="flex flex-col gap-4">
        <div className="flex justify-between items-start gap-3">
          <div>
            <div id="page-sheet-title" className="text-[28px] font-bold">
              Page {n}
            </div>
            <div className="text-muted text-sm">{whereText(n, profile)}</div>
          </div>
          <span className="font-arabic text-[26px] text-brand">{surahArabicAt(n, profile)}</span>
        </div>
        <div className="rounded-[18px] bg-white border border-line p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <span className={clsx('w-3.5 h-3.5 rounded', look.swatch)} />
            <span className="font-bold text-base">{look.status}</span>
          </div>
          {page.isMemorized && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-[14px] bg-paper">
                <div className="text-xs text-muted">Last revised</div>
                <div className="font-bold first-letter:uppercase">{daysText(page.daysSinceTouch)}</div>
              </div>
              <div className="p-3 rounded-[14px] bg-paper">
                <div className="text-xs text-muted">Revised</div>
                <div className="font-bold">
                  {page.totalTouches} {page.totalTouches === 1 ? 'time' : 'times'}
                </div>
                <div className="text-xs text-muted">{strengthLabel(page)}</div>
              </div>
            </div>
          )}
          {page.isMemorized && page.stumbled && (
            <div className="flex items-center gap-2.5 p-3 rounded-[14px] bg-coral-bg">
              <span className="w-2 h-2 rounded-full bg-retention-stumble shrink-0" />
              <span className="flex-1 text-sm text-coral-ink">
                You stumbled here last time, so it comes up first in your plan. It clears the next time you revise it
                smoothly.
              </span>
            </div>
          )}
        </div>
        {page.isMemorized ? (
          <>
            <PrimaryButton onClick={() => onLogRevision(n)}>Log a revision of this page</PrimaryButton>
            <button
              type="button"
              onClick={async () => {
                await globalStore.toggleMemorizedPages([n], false);
                onClose();
                onToast(`Page ${n} marked as not memorized.`);
              }}
              className="h-11 text-muted text-sm font-semibold"
            >
              Mark as not memorized
            </button>
          </>
        ) : (
          <PrimaryButton
            onClick={async () => {
              await globalStore.toggleMemorizedPages([n], true);
              onToast(`Page ${n} marked as memorized.`);
            }}
          >
            Mark as memorized
          </PrimaryButton>
        )}
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// What the colours mean
// ---------------------------------------------------------------------------

export function ColorsSheet({ open, profile, onClose }: { open: boolean; profile: Profile; onClose: () => void }) {
  const warn = profile.stale_warning_days ?? 14;
  const half = Math.floor(warn / 2);
  const rows = [
    { swatch: 'bg-retention-strong', label: 'Strong', desc: `Revised in the last ${half} days` },
    { swatch: 'bg-retention-fading', label: 'Fading', desc: `Last revised ${half + 1} to ${warn} days ago` },
    { swatch: 'bg-retention-needs', label: 'Needs revision', desc: `Not revised for more than ${warn} days` },
    {
      swatch: 'bg-white border-[1.5px] border-dashed border-[#B5B7C8]',
      label: 'Not memorized yet',
      desc: 'Tap a page to mark it'
    },
    { swatch: 'bg-retention-stumble border-[6px] border-white', label: 'Stumbled', desc: 'Comes up first in your daily plan' }
  ];
  return (
    <Sheet open={open} onClose={onClose} labelledBy="colors-title">
      <div className="flex flex-col gap-3.5">
        <div id="colors-title" className="text-xl font-bold">
          What the colours mean
        </div>
        <div className="rounded-[18px] bg-white border border-line overflow-hidden">
          {rows.map((r, i) => (
            <div key={r.label} className={clsx('flex gap-3 items-center px-4 py-[13px]', i > 0 && 'border-t border-line-soft')}>
              <span className={clsx('w-[22px] h-[22px] rounded-[7px] shrink-0', r.swatch)} />
              <span className="flex flex-col">
                <span className="font-semibold">{r.label}</span>
                <span className="text-[13px] text-muted">{r.desc}</span>
              </span>
            </div>
          ))}
        </div>
        <p className="m-0 text-sm text-muted-strong">
          Each page also grows stronger the more you revise it: <b>New</b> up to 10 times, <b>Settling</b> up to 25,{' '}
          <b>Firm</b> after that.
        </p>
        <p className="m-0 text-[13px] text-muted">
          Rabt only counts your revisions and the days since the last one. There is no hidden scoring. You can change the
          number of days in Me.
        </p>
        <button type="button" onClick={onClose} className="t-press h-[50px] rounded-2xl bg-brand text-white font-semibold">
          Got it
        </button>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Share with your teacher
// ---------------------------------------------------------------------------

export function ShareSheet({
  open,
  profile,
  name,
  totalMemorized,
  streaks,
  onClose
}: {
  open: boolean;
  profile: Profile;
  name: string;
  totalMemorized: number;
  streaks: Record<SessionType, ActivityStreak>;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const totalPages = getTotalPages(profile.mushaf_layout);
  const rows = [
    { value: streakText(streaks.revise?.currentStreak ?? 0), label: 'Revision streak' },
    { value: streakText(streaks.memorize?.currentStreak ?? 0), label: 'New pages streak' },
    { value: streakText(streaks.recite?.currentStreak ?? 0), label: 'Recitation streak' }
  ];
  const shareText = `📖 Hifz progress from Rabt (رَبْط)
${name}: ${totalMemorized} of ${totalPages} pages memorized

Revision streak: ${rows[0].value}
New pages streak: ${rows[1].value}
Recitation streak: ${rows[2].value}

Daily revision: ${profile.default_daily_revision_pages || 5} pages a day`;

  return (
    <Sheet open={open} onClose={onClose} labelledBy="share-title">
      <div className="flex flex-col gap-3.5">
        <div id="share-title" className="text-xl font-bold">
          Share with your teacher
        </div>
        <div className="rounded-[22px] bg-brand text-white p-5 flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <span className="font-bold">{name}&apos;s hifz</span>
            <span className="font-arabic text-xl">رَبْط</span>
          </div>
          <div className="text-[34px] font-bold leading-none">{totalMemorized} pages</div>
          <div className="text-sm text-[#DCE3F5]">memorized of {totalPages}</div>
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/25">
            {rows.map(r => (
              <div key={r.label}>
                <div className="font-bold">{r.value}</div>
                <div className="text-xs text-[#C9D2EE]">{r.label}</div>
              </div>
            ))}
          </div>
        </div>
        <PrimaryButton onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank')}>
          Send on WhatsApp
        </PrimaryButton>
        <SecondaryButton
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(shareText);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? 'Copied' : 'Copy as text'}
        </SecondaryButton>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Restore from a backup
// ---------------------------------------------------------------------------

export function RestoreSheet({
  open,
  onClose,
  onDone
}: {
  open: boolean;
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = async ev => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (!parsed || typeof parsed !== 'object' || (!Array.isArray(parsed.memorizedPages) && !Array.isArray(parsed.sessions))) {
          throw new Error('This file is not a Rabt backup.');
        }
        setBusy(true);
        const res = await globalStore.importData(parsed, mode);
        if (!res.success) throw new Error(res.message);
        onDone(`Backup restored: ${res.counts.memorized} pages and ${res.counts.sessions} journal entries.`);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Could not read that file.');
      } finally {
        setBusy(false);
      }
    };
    reader.readAsText(file);
  };

  const opts: { id: 'merge' | 'replace'; label: string; desc: string }[] = [
    { id: 'merge', label: 'Add to what is here', desc: 'Recommended. Keeps your current pages and adds the ones from the file.' },
    { id: 'replace', label: 'Replace everything', desc: 'Deletes what is here and uses only the file.' }
  ];

  return (
    <Sheet open={open} onClose={onClose} labelledBy="restore-title">
      <div className="flex flex-col gap-3.5">
        <SheetHeader id="restore-title" title="Restore from a backup" onClose={onClose} />
        <p className="m-0 text-sm text-muted-strong">
          Choose a Rabt backup file, then decide what to do with what is already here.
        </p>
        {opts.map(o => (
          <button
            key={o.id}
            type="button"
            aria-pressed={mode === o.id}
            onClick={() => setMode(o.id)}
            className={clsx(
              'text-left p-4 rounded-[18px] border-2 bg-white flex flex-col gap-0.5',
              mode === o.id ? 'border-brand' : 'border-line'
            )}
          >
            <span className="font-bold">{o.label}</span>
            <span className="text-[13px] text-muted">{o.desc}</span>
          </button>
        ))}
        {error && <p className="m-0 text-sm text-danger">{error}</p>}
        <input ref={input} type="file" accept=".json,application/json" className="hidden" onChange={onFile} />
        <PrimaryButton onClick={() => input.current?.click()} disabled={busy}>
          {busy ? 'Restoring…' : 'Choose backup file'}
        </PrimaryButton>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Delete all data
// ---------------------------------------------------------------------------

export function WipeSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (msg: string) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} labelledBy="wipe-title">
      <div className="flex flex-col gap-3.5">
        <div id="wipe-title" className="text-xl font-bold">
          Delete all your data?
        </div>
        <p className="m-0 text-sm text-muted-strong">
          This removes every memorized page and every journal entry from this device and your account. It cannot be undone.
          You may want to download a backup first.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await globalStore.clearToEmptyData();
            setBusy(false);
            onDone('All your pages and journal entries were deleted.');
          }}
          className="t-press h-[54px] rounded-2xl bg-danger text-white text-base font-semibold disabled:opacity-60"
        >
          {busy ? 'Deleting…' : 'Delete everything'}
        </button>
        <SecondaryButton onClick={onClose} className="h-12">
          Keep my data
        </SecondaryButton>
      </div>
    </Sheet>
  );
}
