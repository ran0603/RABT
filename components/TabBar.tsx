'use client';

import React from 'react';
import { useSlidingPill } from './ui';
import { clsx } from 'clsx';
import { BookOpen, NotebookText, Plus, Sun, User } from 'lucide-react';

export type Tab = 'today' | 'quran' | 'journal' | 'me';

const LEFT: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'today', label: 'Today', icon: <Sun className="w-[22px] h-[22px]" /> },
  { id: 'quran', label: 'My Quran', icon: <BookOpen className="w-[22px] h-[22px]" /> }
];
const RIGHT: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'journal', label: 'Journal', icon: <NotebookText className="w-[22px] h-[22px]" /> },
  { id: 'me', label: 'Me', icon: <User className="w-[22px] h-[22px]" /> }
];

export function TabBar({ tab, onTab, onLog }: { tab: Tab; onTab: (t: Tab) => void; onLog: () => void }) {
  // Tabs sliding: a soft pill moves behind the active tab's icon.
  const { barRef, pillRef } = useSlidingPill(tab);

  const item = (t: { id: Tab; label: string; icon: React.ReactNode }) => {
    const on = tab === t.id;
    return (
      <button
        key={t.id}
        type="button"
        onClick={() => onTab(t.id)}
        aria-current={on ? 'page' : undefined}
        className={clsx(
          't-press flex-1 h-full flex flex-col items-center justify-center gap-1',
          on ? 'text-brand' : 'text-muted-faint'
        )}
      >
        <span
          data-active={on ? 'true' : undefined}
          className="t-tab w-14 h-8 rounded-full flex items-center justify-center"
        >
          {t.icon}
        </span>
        <span className="text-[11px] font-semibold">{t.label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-full max-w-lg bg-white border-t border-line pb-safe"
    >
      <div ref={barRef} className="t-tabs h-[78px] flex items-stretch px-2">
        <span ref={pillRef} aria-hidden="true" className="t-tabs-pill rounded-full bg-brand-tint" />
        {LEFT.map(item)}
        <div className="flex-1 flex justify-center">
          <button
            type="button"
            onClick={onLog}
            aria-label="Log a session"
            className="t-press t-press--icon -mt-[18px] w-[54px] h-[54px] rounded-full bg-accent text-accent-ink flex items-center justify-center border-4 border-paper shadow-modal"
          >
            <Plus className="w-6 h-6" strokeWidth={2.6} />
          </button>
        </div>
        {RIGHT.map(item)}
      </div>
    </nav>
  );
}
