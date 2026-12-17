/**
 * Presentation helpers for the calm redesign.
 *
 * Everything here is derived from the existing retention engine output
 * (PageRetentionState) and the stored sessions. Nothing is persisted.
 */
import { PageRetentionState, Profile, SessionPage, SessionType, StudySession } from './types';
import { getAdjustedSessionDate, generateDailyRevisionQueue } from './retention-engine';
import { getSurahForPage, getJuzForPage, getSurahsForLayout, getTotalPages } from './quran-meta';

export type Freshness = 'strong' | 'fading' | 'needs' | 'none';

/** One colour scale: Strong / Fading / Needs revision (or not memorized). */
export function freshnessOf(state: PageRetentionState | undefined, profile: Profile): Freshness {
  if (!state || !state.isMemorized) return 'none';
  const warn = profile.stale_warning_days ?? 14;
  const days = state.daysSinceTouch ?? 0;
  if (days <= Math.floor(warn / 2)) return 'strong';
  if (days <= warn) return 'fading';
  return 'needs';
}

/** Strength from lifetime revisions: New (0-10), Settling (11-25), Firm (26+). Same thresholds as the engine. */
export function strengthLabel(state: PageRetentionState): 'New' | 'Settling' | 'Firm' {
  if (state.masteryLevel === 'sage') return 'Firm';
  if (state.masteryLevel === 'amber') return 'Settling';
  return 'New';
}

export const FRESHNESS_LOOK: Record<Freshness, { tile: string; swatch: string; label: string; status: string }> = {
  strong: {
    tile: 'bg-retention-strong text-white border border-retention-strong',
    swatch: 'bg-retention-strong',
    label: 'strong',
    status: 'Strong'
  },
  fading: {
    tile: 'bg-retention-fading text-ink border border-[#93A6DB]',
    swatch: 'bg-retention-fading',
    label: 'fading',
    status: 'Fading, revise soon'
  },
  needs: {
    tile: 'bg-retention-needs text-ink border border-[#E0573D]',
    swatch: 'bg-retention-needs',
    label: 'needs revision',
    status: 'Needs revision'
  },
  none: {
    tile: 'bg-white text-muted-faint border-[1.5px] border-dashed border-[#C4C5D3]',
    swatch: 'bg-white border-[1.5px] border-dashed border-[#B5B7C8]',
    label: 'not memorized',
    status: 'Not memorized yet'
  }
};

export function surahNameAt(page: number, profile: Profile): string {
  return getSurahForPage(page, profile.mushaf_layout).nameEnglish;
}

export function surahArabicAt(page: number, profile: Profile): string {
  return getSurahForPage(page, profile.mushaf_layout).nameArabic;
}

export function whereText(page: number, profile: Profile): string {
  return `${surahNameAt(page, profile)} · Juz ${getJuzForPage(page, profile.mushaf_layout)}`;
}

export function spanName(a: number, b: number, profile: Profile): string {
  const s1 = surahNameAt(a, profile);
  const s2 = surahNameAt(b, profile);
  return s1 === s2 ? s1 : `${s1} to ${s2}`;
}

export function isContiguous(pages: number[]): boolean {
  const sorted = [...pages].sort((x, y) => x - y);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] !== sorted[i - 1] + 1) return false;
  }
  return true;
}

/** "Page 5", "Pages 5–9", or "7 pages" when the set has gaps. */
export function pagesText(pages: number[]): string {
  if (pages.length === 0) return 'No pages';
  const sorted = [...pages].sort((x, y) => x - y);
  if (sorted.length === 1) return `Page ${sorted[0]}`;
  if (isContiguous(sorted)) return `Pages ${sorted[0]}–${sorted[sorted.length - 1]}`;
  return `${sorted.length} pages`;
}

export function pagesSpanName(pages: number[], profile: Profile): string {
  if (pages.length === 0) return '';
  const sorted = [...pages].sort((x, y) => x - y);
  return spanName(sorted[0], sorted[sorted.length - 1], profile);
}

export function daysText(d: number | null): string {
  if (d === null) return 'not yet';
  if (d === 0) return 'today';
  if (d === 1) return 'yesterday';
  return `${d} days ago`;
}

export function range(a: number, b: number): number[] {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const out: number[] = [];
  for (let p = lo; p <= hi; p++) out.push(p);
  return out;
}

/** Local calendar key for a timestamp, shifted by the day cutoff hour (late-night practice counts for the day before). */
export function dayKey(date: Date | string, profile: Profile): string {
  const d = getAdjustedSessionDate(date, profile.day_cutoff_hour ?? 3);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function shiftDays(base: Date, delta: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + delta);
  return d;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function longDate(d: Date): string {
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Groups session pages by session id once, so screens don't filter the whole list repeatedly. */
export function pagesBySession(sessionPages: SessionPage[]): Map<string, SessionPage[]> {
  const map = new Map<string, SessionPage[]>();
  sessionPages.forEach(sp => {
    const list = map.get(sp.session_id);
    if (list) list.push(sp);
    else map.set(sp.session_id, [sp]);
  });
  return map;
}

// ---------------------------------------------------------------------------
// Today's plan
// ---------------------------------------------------------------------------

export interface TodayPlan {
  pages: number[];
  title: string;
  range: string;
  reason: string;
  minutes: number;
}

/**
 * Picks one stretch of consecutive memorized pages, the size of what is still
 * left of today's target, that most needs revising: the highest average days
 * since the last revision, with stumbled pages weighted heavily. When no such
 * stretch exists (memorized pages are scattered), it falls back to the engine's
 * existing daily queue, which picks stumbled pages first and then the stalest.
 */
export function computeTodayPlan(
  retentionMap: Map<number, PageRetentionState>,
  profile: Profile,
  size: number
): TodayPlan | null {
  const total = getTotalPages(profile.mushaf_layout);
  const warn = profile.stale_warning_days ?? 14;
  const goal = Math.max(1, size);

  let best: { pages: number[]; score: number; max: number; stPage: number | null } | null = null;
  for (let start = 1; start + goal - 1 <= total; start++) {
    let ok = true;
    let sum = 0;
    let max = 0;
    let st = 0;
    let stPage: number | null = null;
    for (let p = start; p < start + goal; p++) {
      const s = retentionMap.get(p);
      if (!s || !s.isMemorized) {
        ok = false;
        start = p; // skip past the gap
        break;
      }
      const d = s.daysSinceTouch ?? 0;
      sum += d;
      if (d > max) max = d;
      if (s.stumbled) {
        st++;
        if (stPage === null) stPage = p;
      }
    }
    if (!ok) continue;
    const score = sum / goal + st * 8;
    if (!best || score > best.score) {
      best = { pages: range(start, start + goal - 1), score, max, stPage };
    }
  }

  let pages: number[];
  let max: number;
  let stPage: number | null;
  if (best) {
    pages = best.pages;
    max = best.max;
    stPage = best.stPage;
  } else {
    const queue = generateDailyRevisionQueue(retentionMap, { ...profile, default_daily_revision_pages: goal });
    if (!queue || queue.pages.length === 0) return null;
    pages = queue.pages;
    max = Math.max(...pages.map(p => retentionMap.get(p)?.daysSinceTouch ?? 0));
    const firstStumbled = pages.find(p => retentionMap.get(p)?.stumbled);
    stPage = firstStumbled ?? null;
  }

  const reasons: string[] = [];
  reasons.push(
    max > warn
      ? `Some of these pages have not been revised for ${max} days.`
      : 'These are the pages you revised longest ago.'
  );
  if (stPage !== null) reasons.push(`You stumbled on page ${stPage} last time.`);

  const first = pages[0];
  return {
    pages,
    title: pagesSpanName(pages, profile),
    range: `${pagesText(pages)} · Juz ${getJuzForPage(first, profile.mushaf_layout)}`,
    reason: reasons.join(' '),
    minutes: Math.max(5, pages.length * 3)
  };
}

/** Unique pages revised today (revision sessions only), using the day cutoff. */
export function pagesRevisedToday(
  sessions: StudySession[],
  sessionPages: SessionPage[],
  profile: Profile,
  now: Date = new Date()
): number {
  const today = dayKey(now, profile);
  const ids = new Set(sessions.filter(s => s.type === 'revise' && dayKey(s.logged_at, profile) === today).map(s => s.id));
  const pages = new Set<number>();
  sessionPages.forEach(sp => {
    if (ids.has(sp.session_id)) pages.add(sp.page_number);
  });
  return pages.size;
}

// ---------------------------------------------------------------------------
// Could use a look
// ---------------------------------------------------------------------------

export interface NeedsItem {
  key: string;
  title: string;
  sub: string;
  pages: number[];
  urgent: boolean;
  stumbles: number;
}

/**
 * Up to three stretches of memorized pages that are fading or stumbled, most
 * urgent first. A stretch is one surah; short neighbouring surahs in the same
 * juz (like most of Juz 30) are joined so each item is worth a sitting.
 */
export function computeNeedsALook(
  retentionMap: Map<number, PageRetentionState>,
  profile: Profile,
  excludePages: number[]
): NeedsItem[] {
  const warn = profile.stale_warning_days ?? 14;
  const crit = profile.stale_critical_days ?? 28;
  const exclude = new Set(excludePages);
  const seen = new Set<number>();
  const raw: { first: number; names: string[]; pages: number[]; juz: number }[] = [];

  getSurahsForLayout(profile.mushaf_layout).forEach(su => {
    const pages: number[] = [];
    for (let p = su.startPage; p <= su.endPage; p++) {
      if (seen.has(p)) continue; // a page shared by two surahs belongs to the first
      if (getSurahForPage(p, profile.mushaf_layout).number !== su.number) continue;
      seen.add(p);
      const s = retentionMap.get(p);
      if (s?.isMemorized && !exclude.has(p)) pages.push(p);
    }
    if (pages.length === 0) return;
    raw.push({ first: su.number, names: [su.nameEnglish], pages, juz: getJuzForPage(pages[0], profile.mushaf_layout) });
  });

  // Join short neighbours: both under 3 pages, touching, same juz, at most 6 pages together.
  const merged: typeof raw = [];
  raw.forEach(g => {
    const last = merged[merged.length - 1];
    if (
      last &&
      last.juz === g.juz &&
      last.pages.length < 3 &&
      g.pages.length < 3 &&
      last.pages.length + g.pages.length <= 6 &&
      g.pages[0] - last.pages[last.pages.length - 1] <= 1
    ) {
      last.names.push(...g.names);
      last.pages.push(...g.pages);
    } else {
      merged.push({ ...g, names: [...g.names], pages: [...g.pages] });
    }
  });

  const groups: (NeedsItem & { score: number })[] = [];
  merged.forEach(g => {
    let min = Infinity;
    let max = 0;
    let sum = 0;
    let st = 0;
    g.pages.forEach(p => {
      const s = retentionMap.get(p)!;
      const d = s.daysSinceTouch ?? 0;
      sum += d;
      min = Math.min(min, d);
      max = Math.max(max, d);
      if (s.stumbled) st++;
    });
    const avg = sum / g.pages.length;
    if (avg <= warn / 2 && st === 0) return;

    const last = min === max ? daysText(max) : `${min}–${max} days ago`;
    const title = g.names.length === 1 ? g.names[0] : `${g.names[0]} to ${g.names[g.names.length - 1]}`;
    groups.push({
      key: `surah-${g.first}`,
      title,
      sub: `${pagesText(g.pages)} · last revised ${last}`,
      pages: g.pages,
      urgent: max > warn,
      stumbles: st,
      score: avg + st * 8 + (max >= crit ? 100 : 0)
    });
  });

  groups.sort((a, b) => b.score - a.score);
  return groups.slice(0, 3).map(({ score: _score, ...rest }) => rest);
}

// ---------------------------------------------------------------------------
// Memorizing now
// ---------------------------------------------------------------------------

/** The page after the last newly memorized one, skipping pages already memorized. */
export function nextPageToMemorize(
  retentionMap: Map<number, PageRetentionState>,
  sessions: StudySession[],
  sessionsPages: Map<string, SessionPage[]>,
  profile: Profile
): number | null {
  const total = getTotalPages(profile.mushaf_layout);
  const lastMem = [...sessions]
    .filter(s => s.type === 'memorize')
    .sort((a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime())[0];
  let n = 1;
  if (lastMem) {
    const pages = (sessionsPages.get(lastMem.id) || []).map(sp => sp.page_number);
    if (pages.length) n = Math.max(...pages) + 1;
  }
  for (let tries = 0; tries < total; tries++) {
    if (n > total) n = 1;
    if (!retentionMap.get(n)?.isMemorized) return n;
    n++;
  }
  return null; // everything memorized
}

export type SurahMemoryStatus = 'memorized' | 'partial' | 'not_started';

export interface SurahProgress {
  number: number;
  nameEnglish: string;
  startPage: number;
  endPage: number;
  status: SurahMemoryStatus;
  /** Pages of this surah already marked memorized, in order. */
  memorizedPages: number[];
  /** Pages of this surah not memorized yet, in order. */
  remainingPages: number[];
}

/**
 * How far each surah is memorized, read from the memorized pages.
 * A page that holds the end of one surah and the start of the next counts for both,
 * because memorization is tracked per page.
 */
export function surahProgress(memorizedPages: Set<number>, profile: Profile): SurahProgress[] {
  return getSurahsForLayout(profile.mushaf_layout).map(s => {
    const pages = range(s.startPage, s.endPage);
    const done = pages.filter(p => memorizedPages.has(p));
    const left = pages.filter(p => !memorizedPages.has(p));
    const status: SurahMemoryStatus =
      left.length === 0 ? 'memorized' : done.length === 0 ? 'not_started' : 'partial';
    return {
      number: s.number,
      nameEnglish: s.nameEnglish,
      startPage: s.startPage,
      endPage: s.endPage,
      status,
      memorizedPages: done,
      remainingPages: left
    };
  });
}

// ---------------------------------------------------------------------------
// This week
// ---------------------------------------------------------------------------

export interface WeekDay {
  label: string;
  isToday: boolean;
  isFuture: boolean;
  done: boolean;
}

export function computeWeek(
  sessions: StudySession[],
  sessionsPages: Map<string, SessionPage[]>,
  profile: Profile,
  now: Date = new Date()
): { days: WeekDay[]; revisedPages: number } {
  const letters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const today = getAdjustedSessionDate(now, profile.day_cutoff_hour ?? 3);
  const todayDow = today.getDay();
  const weekStart = profile.week_start_day ?? 0;
  const todayPos = (todayDow - weekStart + 7) % 7;

  const activeDays = new Set(sessions.map(s => dayKey(s.logged_at, profile)));
  const days: WeekDay[] = [];
  const weekKeys = new Set<string>();
  for (let i = 0; i < 7; i++) {
    const offset = i - todayPos;
    const d = shiftDays(today, offset);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const isFuture = offset > 0;
    if (!isFuture) weekKeys.add(key);
    days.push({
      label: letters[d.getDay()],
      isToday: offset === 0,
      isFuture,
      done: !isFuture && activeDays.has(key)
    });
  }

  let revisedPages = 0;
  sessions.forEach(s => {
    if (s.type === 'revise' && weekKeys.has(dayKey(s.logged_at, profile))) {
      revisedPages += (sessionsPages.get(s.id) || []).length;
    }
  });
  return { days, revisedPages };
}

export function streakText(n: number): string {
  if (n === 0) return 'None yet';
  return `${n} ${n === 1 ? 'day' : 'days'}`;
}

// ---------------------------------------------------------------------------
// Journal
// ---------------------------------------------------------------------------

/** Pages practised per day over the last `weeks` weeks, aligned to the week start, oldest first. */
export function computeHeatmap(
  sessions: StudySession[],
  sessionsPages: Map<string, SessionPage[]>,
  profile: Profile,
  weeks: number = 16,
  now: Date = new Date()
): { cells: (number | null)[]; activeDays: number } {
  const counts = new Map<string, number>();
  sessions.forEach(s => {
    const key = dayKey(s.logged_at, profile);
    const n = (sessionsPages.get(s.id) || []).length || 1;
    counts.set(key, (counts.get(key) || 0) + n);
  });

  const today = getAdjustedSessionDate(now, profile.day_cutoff_hour ?? 3);
  const weekStart = profile.week_start_day ?? 0;
  const todayPos = (today.getDay() - weekStart + 7) % 7;
  const totalCells = weeks * 7;
  const cells: (number | null)[] = [];
  let activeDays = 0;
  for (let i = 0; i < totalCells; i++) {
    const offset = i - (totalCells - 7 + todayPos); // 0 = today
    if (offset > 0) {
      cells.push(null);
      continue;
    }
    const d = shiftDays(today, offset);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const c = counts.get(key) || 0;
    if (c > 0) activeDays++;
    cells.push(c);
  }
  return { cells, activeDays };
}

export function journalDayLabel(date: Date | string, profile: Profile, now: Date = new Date()): string {
  const key = dayKey(date, profile);
  if (key === dayKey(now, profile)) return 'Today';
  if (key === dayKey(shiftDays(now, -1), profile)) return 'Yesterday';
  return longDate(getAdjustedSessionDate(date, profile.day_cutoff_hour ?? 3));
}

export function timeText(date: string): string {
  const d = new Date(date);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** Older entries stored mistake tags in the note as "[Tags: a, b] text". */
export function splitTagsFromNote(note: string | null | undefined): { tags: string[]; text: string } {
  if (!note) return { tags: [], text: '' };
  const match = note.match(/^\[Tags:\s*([^\]]*)\]\s*/);
  if (!match) return { tags: [], text: note };
  const tags = match[1].split(',').map(t => t.trim()).filter(Boolean);
  return { tags, text: note.slice(match[0].length) };
}

export const SESSION_TYPE_COPY: Record<SessionType, { label: string; verb: string; ar: string; desc: string; filter: string }> = {
  revise: { label: 'Revised', verb: 'Revised', ar: 'مراجعة', desc: 'Went over pages I already know', filter: 'Revision' },
  memorize: { label: 'Memorized new pages', verb: 'Memorized', ar: 'حفظ', desc: 'Learned pages for the first time', filter: 'New pages' },
  recite: { label: 'Recited to someone', verb: 'Recited', ar: 'تسميع', desc: 'Read from memory to a teacher or friend', filter: 'Recitation' }
};

/** Mistake tags. Ids match the ones the app already wrote into notes. */
export const MISTAKE_TAGS: { id: string; label: string }[] = [
  { id: 'tajweed', label: 'Tajweed rule' },
  { id: 'hesitation', label: 'Hesitation' },
  { id: 'verse_start', label: 'Start of a verse' },
  { id: 'waw_fa', label: 'Waw or fa swapped' },
  { id: 'mutashabihat', label: 'Similar verse' }
];

export function tagLabel(id: string): string {
  return MISTAKE_TAGS.find(t => t.id === id)?.label ?? id;
}
