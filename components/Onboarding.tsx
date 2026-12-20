'use client';

import React, { useState } from 'react';
import { clsx } from 'clsx';
import { MushafLayout, Profile } from '../lib/types';
import { globalStore } from '../lib/store';
import { getJuzBounds } from '../lib/quran-meta';
import { range } from '../lib/hifz-view';
import { DrawnCheck, PrimaryButton, Stepper } from './ui';

const MUSHAFS: { id: MushafLayout; title: string; sub: string }[] = [
  { id: 'madinah_604', title: 'Madinah mushaf', sub: '604 pages, 15 lines a page' },
  { id: 'indopak_848', title: 'Indo-Pak mushaf', sub: '848 pages, 16 lines a page' }
];

/** Three steps for a new account: which mushaf, which juz they know, and a daily goal. */
export function Onboarding({ profile, onDone }: { profile: Profile; onDone: (msg: string) => void }) {
  const [step, setStep] = useState(1);
  // Page side-by-side between steps: forward slides in from the right, back from the left.
  const [dir, setDir] = useState<'forward' | 'back' | null>(null);
  const goStep = (n: number) => {
    setDir(n > step ? 'forward' : 'back');
    setStep(n);
  };
  const [mushaf, setMushaf] = useState<MushafLayout>(profile.mushaf_layout || 'madinah_604');
  const [juzPicks, setJuzPicks] = useState<Set<number>>(new Set());
  const [goal, setGoal] = useState(profile.default_daily_revision_pages || 5);
  const [saving, setSaving] = useState(false);

  const finish = async () => {
    setSaving(true);
    globalStore.updateProfile({ mushaf_layout: mushaf });
    const bounds = getJuzBounds(mushaf);
    const pages = bounds.filter(b => juzPicks.has(b.juzNumber)).flatMap(b => range(b.startPage, b.endPage));
    if (pages.length) await globalStore.toggleMemorizedPages(pages, true);
    globalStore.updateProfile({ default_daily_revision_pages: goal, has_confirmed_onboarding: true });
    onDone('Welcome to Rabt. Here is your first plan.');
  };

  return (
    <div className="min-h-screen bg-paper flex justify-center">
      <div className="w-full max-w-lg px-6 pt-14 pb-8 flex flex-col gap-6 min-h-screen">
        <div className="flex gap-1.5" aria-label={`Step ${step} of 3`}>
          {[1, 2, 3].map(i => (
            <span key={i} className={clsx('t-progress-fill h-1 flex-1 rounded-full', i <= step ? 'bg-brand' : 'bg-line')} />
          ))}
        </div>

        {step === 1 && (
          <div key={1} className={clsx('flex flex-col gap-4', dir && 't-page')} data-dir={dir ?? undefined}>
            <h1 className="text-[28px] font-bold leading-tight">Which mushaf do you use?</h1>
            <p className="text-muted">Page numbers follow the copy you hold. You can change this later.</p>
            {MUSHAFS.map(m => {
              const on = mushaf === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setMushaf(m.id)}
                  className={clsx(
                    't-press text-left rounded-[20px] p-[18px] flex items-center gap-3.5 border-2 bg-white',
                    on ? 'border-brand' : 'border-line'
                  )}
                >
                  <span className="flex-1">
                    <span className="block font-bold text-[17px]">{m.title}</span>
                    <span className="block text-sm text-muted">{m.sub}</span>
                  </span>
                  <span
                    data-checked={on ? 'true' : 'false'}
                    className={clsx(
                      't-check w-6 h-6 rounded-full flex items-center justify-center border-2',
                      on ? 'bg-brand border-brand text-white' : 'border-line-field text-transparent'
                    )}
                  >
                    <DrawnCheck className="w-3 h-3" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {step === 2 && (
          <div key={2} className={clsx('flex flex-col gap-4', dir && 't-page')} data-dir={dir ?? undefined}>
            <h1 className="text-[28px] font-bold leading-tight">What have you memorized?</h1>
            <p className="text-muted">Tap each juz you know. You can fine-tune single pages later in My Quran.</p>
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 30 }, (_, i) => i + 1).map(j => {
                const on = juzPicks.has(j);
                return (
                  <button
                    key={j}
                    type="button"
                    aria-pressed={on}
                    aria-label={`Juz ${j}`}
                    onClick={() =>
                      setJuzPicks(prev => {
                        const next = new Set(prev);
                        if (next.has(j)) next.delete(j);
                        else next.add(j);
                        return next;
                      })
                    }
                    className={clsx(
                      't-press h-[52px] rounded-[14px] font-bold text-[15px] border',
                      on ? 'bg-brand text-white border-brand' : 'bg-white text-ink border-line'
                    )}
                  >
                    {j}
                  </button>
                );
              })}
            </div>
            <div className="text-sm text-muted">
              {juzPicks.size === 0
                ? 'Starting fresh? That is fine, leave them all empty.'
                : `${juzPicks.size} juz selected.`}
            </div>
          </div>
        )}

        {step === 3 && (
          <div key={3} className={clsx('flex flex-col gap-4', dir && 't-page')} data-dir={dir ?? undefined}>
            <h1 className="text-[28px] font-bold leading-tight">How much can you revise each day?</h1>
            <p className="text-muted">Rabt builds a plan of this size each day, starting with what has gone longest.</p>
            <div className="rounded-[22px] bg-white border border-line p-6 flex flex-col items-center gap-3">
              <Stepper
                value={goal}
                valueClassName="min-w-[90px] text-[44px] leading-none"
                onDown={() => setGoal(g => Math.max(1, g - 1))}
                onUp={() => setGoal(g => Math.min(40, g + 1))}
                downLabel="Fewer pages"
                upLabel="More pages"
              />
              <div className="text-muted">pages a day</div>
            </div>
            <div className="text-sm text-muted text-center">
              That is about {Math.max(5, goal * 3)} minutes a day. You can change it any time in Me.
            </div>
          </div>
        )}

        <div className="mt-auto flex gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={() => goStep(step - 1)}
              className="t-press h-[54px] px-6 rounded-2xl border border-line bg-white font-semibold"
            >
              Back
            </button>
          )}
          <div className="flex-1">
            <PrimaryButton
              disabled={saving}
              onClick={() => (step < 3 ? goStep(step + 1) : finish())}
            >
              {step < 3 ? 'Continue' : 'Start'}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
}
