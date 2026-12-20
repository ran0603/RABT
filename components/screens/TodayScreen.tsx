'use client';

import React, { useMemo } from 'react';
import { clsx } from 'clsx';
import { ChevronRight } from 'lucide-react';
import { RabtData } from '../../lib/use-rabt';
import {
  TodayPlan,
  computeNeedsALook,
  computeWeek,
  longDate,
  whereText
} from '../../lib/hifz-view';
import { Card, DrawnCheck, SubtleNumber, SuccessCheck } from '../ui';

interface TodayScreenProps {
  data: RabtData;
  name: string;
  plan: TodayPlan | null;
  revisedToday: number;
  target: number;
  nextPage: number | null;
  onStartPlan: () => void;
  onLogBlank: () => void;
  onRevise: (pages: number[], title: string) => void;
  onMemorize: () => void;
  onGoQuran: () => void;
}

export function TodayScreen({
  data,
  name,
  plan,
  revisedToday,
  target,
  nextPage,
  onStartPlan,
  onLogBlank,
  onRevise,
  onMemorize,
  onGoQuran
}: TodayScreenProps) {
  const { profile, retentionMap, sessions, sessionPagesById, streaks, totalMemorized } = data;
  const done = revisedToday >= target;
  const week = useMemo(() => computeWeek(sessions, sessionPagesById, profile), [sessions, sessionPagesById, profile]);
  const needs = useMemo(
    () => computeNeedsALook(retentionMap, profile, done || !plan ? [] : plan.pages),
    [retentionMap, profile, plan, done]
  );
  const firstName = name.split(' ')[0] || name;

  const streakRows = [
    { n: streaks.revise?.currentStreak ?? 0, label: 'Revision streak', color: 'text-brand' },
    { n: streaks.memorize?.currentStreak ?? 0, label: 'New pages streak', color: 'text-coral-deep' },
    { n: streaks.recite?.currentStreak ?? 0, label: 'Recitation streak', color: 'text-navy-ink' }
  ];

  return (
    <div className="px-5 pt-14 pb-7 flex flex-col gap-[18px]">
      <div>
        <div className="text-[13px] font-semibold text-muted">{longDate(new Date())}</div>
        <h1 className="mt-0.5 text-[26px] font-bold tracking-[-0.01em] leading-tight">Assalamu alaikum, {firstName}</h1>
      </div>

      {/* Today's revision */}
      {totalMemorized === 0 ? (
        <div className="rounded-3xl bg-brand text-white p-[22px] flex flex-col gap-3.5">
          <span className="text-[13px] font-semibold tracking-[0.04em] uppercase text-[#C9D2EE]">Today&apos;s revision</span>
          <div className="text-[28px] font-bold leading-[1.15]">Nothing to revise yet</div>
          <p className="m-0 text-sm text-[#DCE3F5]">Mark what you have memorized in My Quran and Rabt will plan your revision.</p>
          <button type="button" onClick={onGoQuran} className="t-press h-[52px] rounded-2xl bg-white text-brand-dark text-base font-bold">
            Open My Quran
          </button>
        </div>
      ) : done || !plan ? (
        <Card className="rounded-3xl p-[22px] flex gap-3.5 items-center">
          <div className="w-12 h-12 rounded-full bg-brand-tint text-brand flex items-center justify-center shrink-0">
            <SuccessCheck className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="font-bold text-[17px]">Today&apos;s revision is done</div>
            <div className="text-sm text-muted">
              Masha&apos;Allah. <SubtleNumber value={revisedToday} /> {revisedToday === 1 ? 'page' : 'pages'} revised today.
            </div>
          </div>
        </Card>
      ) : (
        <div className="rounded-3xl bg-brand text-white p-[22px] flex flex-col gap-3.5">
          <div className="flex justify-between items-center">
            <span className="text-[13px] font-semibold tracking-[0.04em] uppercase text-[#C9D2EE]">
              Today&apos;s revision
            </span>
            <span className="text-[13px] text-[#C9D2EE]">About {plan.minutes} min</span>
          </div>
          <div>
            <div className="text-[28px] font-bold leading-[1.15]">{plan.title}</div>
            <div className="text-[15px] text-[#DCE3F5] mt-1">{plan.range}</div>
          </div>
          <p className="m-0 text-sm text-[#DCE3F5]">
            {plan.reason}
            {revisedToday > 0 && ` You have already revised ${revisedToday} of ${target} today.`}
          </p>
          <button type="button" onClick={onStartPlan} className="t-press h-[52px] rounded-2xl bg-white text-brand-dark text-base font-bold">
            Start revising
          </button>
        </div>
      )}
      <button type="button" onClick={onLogBlank} className="t-press self-center -mt-1.5 h-11 text-brand text-[15px] font-semibold">
        Log something else
      </button>

      {/* This week */}
      <Card className="p-[18px] flex flex-col gap-3.5">
        <div className="flex justify-between items-baseline">
          <span className="font-bold text-base">This week</span>
          <span className="text-[13px] text-muted">
            <SubtleNumber value={week.revisedPages} /> {week.revisedPages === 1 ? 'page' : 'pages'} revised
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {week.days.map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <span className={clsx('text-xs font-semibold', d.isToday ? 'text-brand' : 'text-muted')}>{d.label}</span>
              <span
                role="img"
                data-checked={d.done ? 'true' : 'false'}
                className={clsx(
                  't-check w-[30px] h-[30px] rounded-full border-2 flex items-center justify-center text-white',
                  d.done ? 'bg-brand border-brand' : d.isToday ? 'border-brand' : 'border-line-field',
                  d.isFuture && 'opacity-60'
                )}
                aria-label={d.done ? 'Practised' : d.isFuture ? 'Coming up' : 'No practice'}
              >
                <DrawnCheck className={clsx('w-3 h-3', !d.done && 'invisible')} />
              </span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 pt-3 border-t border-line-soft">
          {streakRows.map(s => (
            <div key={s.label}>
              <div className={clsx('text-lg font-bold', s.color)}>
                {s.n === 0 ? 'None yet' : <SubtleNumber value={s.n} suffix={s.n === 1 ? ' day' : ' days'} />}
              </div>
              <div className="text-xs text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Could use a look */}
      {needs.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <div className="flex justify-between items-baseline">
            <h2 className="m-0 text-[17px] font-bold">Could use a look</h2>
            <span className="text-[13px] text-muted">Tap to revise</span>
          </div>
          <Card className="overflow-hidden">
            {needs.map((nd, i) => (
              <button
                key={nd.key}
                type="button"
                onClick={() => onRevise(nd.pages, `Revise ${nd.title}`)}
                className={clsx('w-full text-left flex items-center gap-3 px-4 py-3.5', i > 0 && 'border-t border-line-soft')}
              >
                <span
                  className={clsx('w-2.5 h-2.5 rounded-full shrink-0', nd.urgent ? 'bg-retention-needs' : 'bg-retention-fading')}
                />
                <span className="flex-1 flex flex-col min-w-0">
                  <span className="font-semibold">{nd.title}</span>
                  <span className="text-[13px] text-muted">{nd.sub}</span>
                </span>
                {nd.stumbles > 0 && (
                  <span className="text-xs font-semibold text-coral-deep bg-coral-bg px-2 py-[3px] rounded-[10px] shrink-0">
                    {nd.stumbles} {nd.stumbles === 1 ? 'stumble' : 'stumbles'}
                  </span>
                )}
                <ChevronRight className="w-[18px] h-[18px] text-muted-faint shrink-0" />
              </button>
            ))}
          </Card>
        </div>
      )}

      {/* Memorizing now */}
      {nextPage && (
        <div className="rounded-[20px] bg-coral-bg border border-coral-line p-[18px] flex items-center gap-3.5">
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-semibold text-coral-ink">Memorizing now</div>
            <div className="text-[17px] font-bold mt-0.5">Next up: page {nextPage}</div>
            <div className="text-[13px] text-muted">{whereText(nextPage, profile)}</div>
          </div>
          <button
            type="button"
            onClick={onMemorize}
            className="t-press h-11 px-4 rounded-[14px] border border-coral-line bg-white text-coral-ink font-semibold shrink-0"
          >
            Log new pages
          </button>
        </div>
      )}
    </div>
  );
}
