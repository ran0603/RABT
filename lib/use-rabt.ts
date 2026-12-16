'use client';

import { useEffect, useMemo, useState } from 'react';
import { globalStore } from './store';
import { calculateIndependentStreaks, calculateRetentionStates } from './retention-engine';
import { pagesBySession } from './hifz-view';

function snapshot() {
  return {
    memorized: globalStore.getMemorizedPages(),
    sessions: globalStore.getSessions(),
    sessionPages: globalStore.getSessionPages(),
    profile: globalStore.getProfile()
  };
}

export type RabtSnapshot = ReturnType<typeof snapshot>;

/** Subscribes to the store and derives what every screen needs. */
export function useRabtData() {
  const [state, setState] = useState<RabtSnapshot>(snapshot);

  useEffect(() => {
    setState(snapshot());
    return globalStore.subscribe(() => setState(snapshot()));
  }, []);

  const retentionMap = useMemo(
    () => calculateRetentionStates(state.memorized, state.sessions, state.sessionPages, state.profile),
    [state]
  );

  const streaks = useMemo(
    () => calculateIndependentStreaks(state.sessions, state.profile),
    [state.sessions, state.profile]
  );

  const sessionPagesById = useMemo(() => pagesBySession(state.sessionPages), [state.sessionPages]);

  const totalMemorized = useMemo(() => {
    let n = 0;
    retentionMap.forEach(p => {
      if (p.isMemorized) n++;
    });
    return n;
  }, [retentionMap]);

  return {
    ...state,
    retentionMap,
    streaks,
    sessionPagesById,
    totalMemorized,
    refresh: () => setState(snapshot())
  };
}

export type RabtData = ReturnType<typeof useRabtData>;
