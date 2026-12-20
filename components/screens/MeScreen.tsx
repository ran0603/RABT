'use client';

import React, { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { ChevronRight, Download, HelpCircle, LogOut, MailWarning, Smartphone, Upload } from 'lucide-react';
import { RabtData } from '../../lib/use-rabt';
import { MushafLayout, Profile } from '../../lib/types';
import { globalStore } from '../../lib/store';
import { getLocalUser, isSupabaseConfigured, supabase } from '../../lib/supabase-client';
import { Card, ScreenTitle, Segmented, Stepper } from '../ui';

const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Riyadh',
  'Asia/Dubai',
  'Asia/Jakarta',
  'Asia/Karachi',
  'Asia/Kuala_Lumpur',
  'Australia/Sydney'
];

const CUTOFFS = [0, 1, 2, 3, 4];

function cutoffLabel(h: number) {
  return h === 0 ? '12 am (midnight)' : `${h} am`;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function SettingRow({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3.5">
      <div className="min-w-0">
        <div className="font-semibold text-[15px]">{title}</div>
        {sub && <div className="text-[13px] text-muted">{sub}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function LinkRow({
  icon,
  title,
  sub,
  onClick
}: {
  icon: React.ReactNode;
  title: string;
  sub?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="w-full text-left flex items-center gap-3.5 px-4 py-3.5">
      <span className="w-9 h-9 rounded-xl bg-brand-tint text-brand flex items-center justify-center shrink-0">{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-[15px]">{title}</span>
        {sub && <span className="block text-[13px] text-muted">{sub}</span>}
      </span>
      <ChevronRight className="w-4 h-4 text-muted-faint" />
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[13px] font-semibold text-muted pl-1">{title}</div>
      <Card className="overflow-hidden divide-y divide-line-soft">{children}</Card>
    </div>
  );
}

const selectClass =
  'h-10 rounded-xl border border-line-field bg-white px-2.5 text-sm font-semibold text-ink outline-none focus:border-brand max-w-[170px]';

export function MeScreen({
  data,
  onOpenColors,
  onOpenRestore,
  onOpenWipe,
  onSignOut,
  onToast
}: {
  data: RabtData;
  onOpenColors: () => void;
  onOpenRestore: () => void;
  onOpenWipe: () => void;
  onSignOut: () => void;
  onToast: (msg: string) => void;
}) {
  const { profile } = data;
  const [user, setUser] = useState<{ name: string; email: string }>({ name: '', email: '' });
  const [unverified, setUnverified] = useState(false);
  const [sending, setSending] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const local = getLocalUser();
    setUser({ name: profile.full_name || local?.fullName || '', email: local?.email || '' });

    let cancelled = false;
    (async () => {
      if (!local) return;
      if (isSupabaseConfigured && supabase) {
        try {
          const {
            data: { user: remote }
          } = await supabase.auth.getUser();
          if (remote && !cancelled) {
            setUser(u => ({ ...u, email: remote.email || u.email }));
            setUnverified(!(remote.email_confirmed_at || remote.confirmed_at));
            return;
          }
        } catch {
          // fall through to the local default
        }
      }
      // Local demo sessions have no confirmed email, as before.
      if (!cancelled) setUnverified(true);
    })();

    setStandalone(
      window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => {
      cancelled = true;
      window.removeEventListener('beforeinstallprompt', onPrompt);
    };
  }, [profile.full_name]);

  const update = (patch: Partial<Profile>) => {
    globalStore.updateProfile(patch);
  };

  const resend = async () => {
    if (!user.email) return;
    setSending(true);
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.auth.resend({ type: 'signup', email: user.email });
        onToast(error ? `Could not send it: ${error.message}` : 'Check your inbox for the confirmation link.');
      } catch {
        onToast('Could not send it. Try again in a moment.');
      }
    } else {
      onToast('This is a local account, so there is no email to confirm.');
    }
    setSending(false);
  };

  const install = async () => {
    if (standalone) return onToast('Rabt is already installed on this device.');
    if (installEvent) {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      setInstallEvent(null);
      if (choice.outcome === 'accepted') onToast('Rabt is installed.');
      return;
    }
    const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    onToast(
      ios
        ? 'In Safari, tap Share, then Add to Home Screen.'
        : "Open your browser's menu and choose Install app or Add to Home screen."
    );
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(globalStore.exportData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rabt-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onToast('Backup downloaded.');
  };

  const warn = profile.stale_warning_days || 14;
  const crit = profile.stale_critical_days || 28;
  const target = profile.default_daily_revision_pages || 5;
  const initial = (user.name || user.email || '?').trim().charAt(0).toUpperCase();

  return (
    <div className="px-5 pt-14 pb-7 flex flex-col gap-[22px]">
      <ScreenTitle>Me</ScreenTitle>

      <div className="flex items-center gap-3.5">
        <span className="w-14 h-14 rounded-full bg-brand text-white flex items-center justify-center text-[22px] font-bold">
          {initial}
        </span>
        <div className="min-w-0">
          <div className="font-bold text-lg truncate">{user.name || 'Your account'}</div>
          {user.email && <div className="text-sm text-muted truncate">{user.email}</div>}
        </div>
      </div>

      {unverified && (
        <div className="rounded-[18px] bg-coral-bg border border-coral-line p-4 flex gap-3">
          <MailWarning className="w-5 h-5 text-coral-deep shrink-0 mt-0.5" />
          <div className="flex-1 flex flex-col gap-2">
            <div className="text-sm text-coral-ink">Confirm your email so your progress syncs to your other devices.</div>
            <button
              type="button"
              onClick={resend}
              disabled={sending}
              className="t-press self-start h-9 px-3.5 rounded-[10px] bg-white border border-coral-line text-coral-deep text-sm font-semibold disabled:opacity-60"
            >
              {sending ? 'Sending…' : 'Resend'}
            </button>
          </div>
        </div>
      )}

      <Section title="Your practice">
        <div className="px-4 py-3.5 flex flex-col gap-2.5">
          <div className="font-semibold text-[15px]">Mushaf</div>
          <Segmented<MushafLayout>
            options={[
              { value: 'madinah_604', label: 'Madinah · 604 pages' },
              { value: 'indopak_848', label: 'Indo-Pak · 848 pages' }
            ]}
            value={profile.mushaf_layout}
            onChange={v => update({ mushaf_layout: v })}
          />
        </div>
        <SettingRow title="Pages to revise each day" sub="Size of your daily plan">
          <Stepper
            value={target}
            onDown={() => update({ default_daily_revision_pages: Math.max(1, target - 1) })}
            onUp={() => update({ default_daily_revision_pages: Math.min(40, target + 1) })}
            downLabel="Fewer pages"
            upLabel="More pages"
          />
        </SettingRow>
        <SettingRow title="Needs revision after" sub="Pages turn coral after this long">
          <Stepper
            value={warn}
            suffix=" d"
            onDown={() => update({ stale_warning_days: Math.max(4, warn - 1) })}
            onUp={() => {
              const next = Math.min(60, warn + 1);
              update({ stale_warning_days: next, stale_critical_days: Math.max(crit, next + 1) });
            }}
            downLabel="Fewer days"
            upLabel="More days"
          />
        </SettingRow>
        <SettingRow title="Urgent after" sub="Shown first in Could use a look">
          <Stepper
            value={crit}
            suffix=" d"
            onDown={() => update({ stale_critical_days: Math.max(warn + 1, crit - 1) })}
            onUp={() => update({ stale_critical_days: Math.min(90, crit + 1) })}
            downLabel="Fewer days"
            upLabel="More days"
          />
        </SettingRow>
      </Section>

      <Section title="Your days">
        <div className="px-4 py-3.5 flex flex-col gap-2.5">
          <div className="font-semibold text-[15px]">Week starts on</div>
          <Segmented<number>
            options={[
              { value: 0, label: 'Sunday' },
              { value: 1, label: 'Monday' },
              { value: 6, label: 'Saturday' }
            ]}
            value={profile.week_start_day ?? 0}
            onChange={v => update({ week_start_day: v })}
          />
        </div>
        <SettingRow title="A new day starts at" sub="Late-night revision still counts for the day before">
          <select
            aria-label="A new day starts at"
            className={selectClass}
            value={profile.day_cutoff_hour ?? 3}
            onChange={e => update({ day_cutoff_hour: Number(e.target.value) })}
          >
            {CUTOFFS.map(h => (
              <option key={h} value={h}>
                {cutoffLabel(h)}
              </option>
            ))}
          </select>
        </SettingRow>
        <SettingRow title="Time zone">
          <select
            aria-label="Time zone"
            className={selectClass}
            value={profile.timezone || 'UTC'}
            onChange={e => update({ timezone: e.target.value })}
          >
            {(TIMEZONES.includes(profile.timezone) ? TIMEZONES : [profile.timezone, ...TIMEZONES]).map(tz => (
              <option key={tz} value={tz}>
                {tz.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </SettingRow>
      </Section>

      <Section title="App and data">
        <LinkRow icon={<HelpCircle className="w-[18px] h-[18px]" />} title="What the colours mean" onClick={onOpenColors} />
        <LinkRow
          icon={<Smartphone className="w-[18px] h-[18px]" />}
          title={standalone ? 'Installed on this phone' : 'Install on this phone'}
          sub="Works offline once installed"
          onClick={install}
        />
        <LinkRow
          icon={<Download className="w-[18px] h-[18px]" />}
          title="Download a backup"
          sub="A file with all your pages and journal"
          onClick={download}
        />
        <LinkRow icon={<Upload className="w-[18px] h-[18px]" />} title="Restore from a backup" onClick={onOpenRestore} />
      </Section>

      <button
        type="button"
        onClick={onSignOut}
        className={clsx('t-press h-[52px] rounded-2xl border border-line bg-white font-semibold flex items-center justify-center gap-2')}
      >
        <LogOut className="w-4 h-4" />
        Sign out
      </button>
      <button type="button" onClick={onOpenWipe} className="self-center h-10 px-2 text-danger font-semibold text-sm">
        Delete all my data
      </button>
    </div>
  );
}
