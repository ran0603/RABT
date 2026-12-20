'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { globalStore } from '../lib/store';
import { getLocalUser, setLocalUser } from '../lib/supabase-client';
import { useRabtData } from '../lib/use-rabt';
import { computeTodayPlan, nextPageToMemorize, pagesRevisedToday } from '../lib/hifz-view';
import { WelcomeAuthScreen } from '../components/WelcomeAuthScreen';
import { Onboarding } from '../components/Onboarding';
import { TabBar, Tab } from '../components/TabBar';
import { Toast } from '../components/ui';
import { TodayScreen } from '../components/screens/TodayScreen';
import { QuranScreen, JuzScreen } from '../components/screens/QuranScreens';
import { JournalScreen } from '../components/screens/JournalScreen';
import { MeScreen } from '../components/screens/MeScreen';
import { LogDraft, LogSheet } from '../components/sheets/LogSheet';
import { ColorsSheet, PageSheet, RestoreSheet, ShareSheet, WipeSheet } from '../components/sheets/InfoSheets';

const TABS: Tab[] = ['today', 'quran', 'journal', 'me'];

/** Reads "#quran/12" style hashes so tabs survive a reload and the back button works. */
function readHash(): { tab: Tab; juz: number | null } {
  if (typeof window === 'undefined') return { tab: 'today', juz: null };
  const [t, j] = window.location.hash.replace(/^#/, '').split('/');
  const tab = (TABS as string[]).includes(t) ? (t as Tab) : 'today';
  const juz = tab === 'quran' && j && /^\d+$/.test(j) ? Number(j) : null;
  return { tab, juz };
}

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const data = useRabtData();
  const { profile, retentionMap, sessions, sessionPages, sessionPagesById, streaks, totalMemorized } = data;

  const [tab, setTab] = useState<Tab>('today');
  const [juz, setJuz] = useState<number | null>(null);
  const [logDraft, setLogDraft] = useState<LogDraft | null>(null);
  const [pageOpen, setPageOpen] = useState<number | null>(null);
  const [sheet, setSheet] = useState<'colors' | 'share' | 'restore' | 'wipe' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Page side-by-side: screens further right (or a juz inside My Quran) slide in from
  // the right, earlier ones from the left. null until the first move, so the first
  // screen doesn't slide on load.
  const [dir, setDir] = useState<'forward' | 'back' | null>(null);
  const route = useRef<{ tab: Tab; juz: number | null }>({ tab: 'today', juz: null });

  const moveTo = useCallback((next: Tab, nextJuz: number | null, animate: boolean) => {
    const rank = (t: Tab, j: number | null) => TABS.indexOf(t) * 2 + (j === null ? 0 : 1);
    const before = rank(route.current.tab, route.current.juz);
    const after = rank(next, nextJuz);
    if (animate && before !== after) setDir(after > before ? 'forward' : 'back');
    route.current = { tab: next, juz: nextJuz };
    setTab(next);
    setJuz(nextJuz);
  }, []);

  // iOS Safari only applies :active (the button press transition) while a touch listener exists.
  useEffect(() => {
    const noop = () => {};
    document.addEventListener('touchstart', noop, { passive: true });
    return () => document.removeEventListener('touchstart', noop);
  }, []);

  // Auth check on mount, then pull this account's data from the server when it is configured.
  useEffect(() => {
    const user = getLocalUser();
    setIsAuthenticated(Boolean(user));
    if (user?.id) globalStore.syncWithRemoteUser(user.id).then(() => data.refresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const h = readHash();
    moveTo(h.tab, h.juz, false);
    const apply = () => {
      const next = readHash();
      moveTo(next.tab, next.juz, true);
    };
    window.addEventListener('hashchange', apply);
    return () => window.removeEventListener('hashchange', apply);
  }, [moveTo]);

  const go = useCallback((next: Tab, nextJuz: number | null = null) => {
    const hash = next === 'today' ? '' : nextJuz ? `#${next}/${nextJuz}` : `#${next}`;
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash || window.location.pathname);
    }
    moveTo(next, nextJuz, true);
    window.scrollTo({ top: 0 });
  }, [moveTo]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const target = profile.default_daily_revision_pages || 5;
  const revisedToday = useMemo(() => pagesRevisedToday(sessions, sessionPages, profile), [sessions, sessionPages, profile]);
  const plan = useMemo(
    () => computeTodayPlan(retentionMap, profile, Math.max(1, target - revisedToday)),
    [retentionMap, profile, target, revisedToday]
  );
  const nextPage = useMemo(
    () => nextPageToMemorize(retentionMap, sessions, sessionPagesById, profile),
    [retentionMap, sessions, sessionPagesById, profile]
  );

  const name = profile.full_name || getLocalUser()?.fullName || 'friend';

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <span className="w-14 h-14 rounded-[18px] bg-brand text-white flex items-center justify-center font-arabic text-xl animate-pulse">
          رَبْط
        </span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <WelcomeAuthScreen onAuthenticated={() => setIsAuthenticated(true)} />;
  }

  if (profile.has_confirmed_onboarding !== true) {
    return (
      <>
        <Onboarding
          profile={profile}
          onDone={msg => {
            go('today');
            showToast(msg);
          }}
        />
        <Toast message={toast} />
      </>
    );
  }

  const openLog = (d: LogDraft) => {
    setPageOpen(null);
    setLogDraft(d);
  };

  return (
    <div className="min-h-screen bg-paper">
      <main className="w-full max-w-lg mx-auto pb-[110px]">
        <div key={`${tab}-${juz ?? ''}`} className={dir ? 't-page' : undefined} data-dir={dir ?? undefined}>
        {tab === 'today' && (
          <TodayScreen
            data={data}
            name={name}
            plan={plan}
            revisedToday={revisedToday}
            target={target}
            nextPage={nextPage}
            onStartPlan={() => plan && openLog({ type: 'revise', step: 3, pages: plan.pages, title: plan.title })}
            onLogBlank={() => openLog({ type: 'revise', step: 1, pages: [] })}
            onRevise={(pages, title) => openLog({ type: 'revise', step: 3, pages, title })}
            onMemorize={() => openLog({ type: 'memorize', step: 2, pages: nextPage ? [nextPage] : [] })}
            onGoQuran={() => go('quran')}
          />
        )}
        {tab === 'quran' && juz === null && (
          <QuranScreen data={data} onOpenJuz={j => go('quran', j)} onOpenColors={() => setSheet('colors')} />
        )}
        {tab === 'quran' && juz !== null && (
          <JuzScreen
            key={juz}
            data={data}
            juz={juz}
            onBack={() => go('quran')}
            onOpenPage={setPageOpen}
            onLogSelection={pages => openLog({ type: 'revise', step: 1, pages })}
            onToast={showToast}
          />
        )}
        {tab === 'journal' && <JournalScreen data={data} onShare={() => setSheet('share')} onToast={showToast} />}
        {tab === 'me' && (
          <MeScreen
            data={data}
            onOpenColors={() => setSheet('colors')}
            onOpenRestore={() => setSheet('restore')}
            onOpenWipe={() => setSheet('wipe')}
            onSignOut={() => {
              setLocalUser(null);
              setIsAuthenticated(false);
              go('today');
            }}
            onToast={showToast}
          />
        )}
        </div>
      </main>

      <TabBar tab={tab} onTab={t => go(t)} onLog={() => openLog({ type: 'revise', step: 1, pages: [] })} />

      <LogSheet
        draft={logDraft}
        profile={profile}
        plan={plan}
        nextPage={nextPage}
        memorized={data.memorized}
        onClose={() => setLogDraft(null)}
        onSaved={msg => {
          setLogDraft(null);
          showToast(msg);
        }}
      />
      <PageSheet
        page={pageOpen !== null ? retentionMap.get(pageOpen) ?? null : null}
        profile={profile}
        onClose={() => setPageOpen(null)}
        onLogRevision={p => openLog({ type: 'revise', step: 3, pages: [p] })}
        onToast={showToast}
      />
      <ColorsSheet open={sheet === 'colors'} profile={profile} onClose={() => setSheet(null)} />
      <ShareSheet
        open={sheet === 'share'}
        profile={profile}
        name={name}
        totalMemorized={totalMemorized}
        streaks={streaks}
        onClose={() => setSheet(null)}
      />
      <RestoreSheet
        open={sheet === 'restore'}
        onClose={() => setSheet(null)}
        onDone={msg => {
          setSheet(null);
          showToast(msg);
        }}
      />
      <WipeSheet
        open={sheet === 'wipe'}
        onClose={() => setSheet(null)}
        onDone={msg => {
          setSheet(null);
          go('today');
          showToast(msg);
        }}
      />
      <Toast message={toast} />
    </div>
  );
}
