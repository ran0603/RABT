'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { ChevronLeft, X } from 'lucide-react';

// Motion in this file follows transitions.dev (see app/transitions.css for the CSS).

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx('rounded-[20px] bg-white border border-line', className)}>{children}</div>;
}

export function ScreenTitle({ children }: { children: React.ReactNode }) {
  return <h1 className="m-0 text-[26px] font-bold tracking-[-0.01em] leading-tight">{children}</h1>;
}

export function PrimaryButton({
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={clsx(
        't-press h-[54px] rounded-2xl bg-brand text-white text-base font-semibold disabled:opacity-50 active:bg-brand-dark',
        className
      )}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={clsx('t-press h-[50px] rounded-2xl border border-line-field bg-white text-ink font-semibold', className)}
    >
      {children}
    </button>
  );
}

export function RoundIconButton({
  label,
  onClick,
  children
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="t-press t-press--icon w-10 h-10 shrink-0 rounded-full bg-line-soft text-ink flex items-center justify-center"
    >
      {children}
    </button>
  );
}

/**
 * Number subtle change: changed digits cross-fade in place, rising when the
 * value goes up and falling when it goes down. Unchanged digits stay still.
 */
export function SubtleNumber({ value, suffix, className }: { value: number; suffix?: string; className?: string }) {
  const [state, setState] = useState<{ shown: number; from: number | null; key: number }>({
    shown: value,
    from: null,
    key: 0
  });
  if (state.shown !== value) setState({ shown: value, from: state.shown, key: state.key + 1 });

  const str = value.toLocaleString('en-US');
  const prev = state.from === null ? null : state.from.toLocaleString('en-US');
  const sameLength = prev !== null && prev.length === str.length;
  const animating = prev !== null && prev !== str;

  return (
    <span
      key={state.key}
      className={clsx('t-subtle-number', animating && 'is-animating', className)}
      style={{ '--subtle-dir': state.from !== null && value < state.from ? '-1' : '1' } as React.CSSProperties}
    >
      {[...str].map((ch, i) => {
        if (!animating || (sameLength && prev![i] === ch)) return <React.Fragment key={i}>{ch}</React.Fragment>;
        return (
          <span key={i} className="t-subtle-slot">
            {sameLength && (
              <span className="t-subtle-old" aria-hidden="true">
                {prev![i]}
              </span>
            )}
            <span className="t-subtle-new">{ch}</span>
          </span>
        );
      })}
      {suffix}
    </span>
  );
}

export function Stepper({
  value,
  suffix,
  onDown,
  onUp,
  downLabel,
  upLabel,
  valueClassName
}: {
  value: number;
  suffix?: string;
  onDown: () => void;
  onUp: () => void;
  downLabel: string;
  upLabel: string;
  valueClassName?: string;
}) {
  const btn =
    't-press t-press--icon w-9 h-9 rounded-full border border-line-field bg-white text-brand text-lg leading-none flex items-center justify-center shrink-0';
  return (
    <div className="flex items-center gap-2.5">
      <button type="button" aria-label={downLabel} onClick={onDown} className={btn}>
        −
      </button>
      <span className={clsx('text-center font-bold', valueClassName ?? 'min-w-[58px]')} aria-live="polite">
        <SubtleNumber value={value} suffix={suffix} />
      </span>
      <button type="button" aria-label={upLabel} onClick={onUp} className={btn}>
        +
      </button>
    </div>
  );
}

/**
 * Tabs sliding: one pill slides to the active item. Mark the active item with
 * data-active="true" inside the element that gets barRef; that element must be
 * positioned (the t-tabs class does it). The pill snaps into place on first
 * paint and on resize, and tweens whenever activeKey changes.
 */
export function useSlidingPill(activeKey: unknown) {
  const barRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const painted = useRef(false);

  const place = useCallback((animate: boolean) => {
    const bar = barRef.current;
    const pill = pillRef.current;
    if (!bar || !pill) return;
    const tab = bar.querySelector<HTMLElement>('[data-active="true"]');
    if (!tab) {
      pill.style.opacity = '0';
      return;
    }
    const apply = () => {
      pill.style.opacity = '1';
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
      pill.style.top = `${tab.offsetTop}px`;
      pill.style.height = `${tab.offsetHeight}px`;
    };
    if (animate) {
      apply();
      return;
    }
    const prev = pill.style.transition;
    pill.style.transition = 'none';
    apply();
    void pill.offsetWidth;
    pill.style.transition = prev;
  }, []);

  useLayoutEffect(() => {
    place(painted.current);
    painted.current = true;
  }, [activeKey, place]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(bar);
    return () => ro.disconnect();
  }, [place]);

  return { barRef, pillRef };
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  className,
  itemClassName,
  pillClassName,
  activeTextClassName
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  itemClassName?: string;
  /** Background of the sliding pill; may depend on the chosen value. */
  pillClassName?: string;
  activeTextClassName?: string;
}) {
  const { barRef, pillRef } = useSlidingPill(value);
  return (
    <div
      ref={barRef}
      className={clsx('t-tabs grid gap-1 p-1 rounded-xl bg-well', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span ref={pillRef} aria-hidden="true" className={clsx('t-tabs-pill rounded-[9px]', pillClassName ?? 'bg-white shadow-subtle')} />
      {options.map(o => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={on}
            data-active={on ? 'true' : undefined}
            onClick={() => onChange(o.value)}
            className={clsx(
              't-tab h-[38px] rounded-[9px] text-[13px] font-semibold',
              on ? activeTextClassName ?? 'text-brand-dark' : 'text-muted',
              itemClassName
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const SHEET_CLOSE_MS = 250; // --sheet-close-dur

/**
 * Drawer / sheet: a bottom sheet that slides up over a fading backdrop, leaves
 * on a shorter clock, and can be dragged down by its grip to close. It keeps
 * showing its last content while it slides away. Closes on backdrop tap and Escape.
 */
export function Sheet({
  open,
  onClose,
  children,
  labelledBy
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  labelledBy?: string;
}) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const kept = useRef<React.ReactNode>(children);
  if (open) kept.current = children;
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const drag = useRef<{ start: number; t: number; d: number; size: number } | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      returnTo.current = document.activeElement as HTMLElement | null;
      // Two frames: the closed state must paint before it can slide open.
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setShown(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }
    setShown(false);
    const panel = panelRef.current;
    if (panel && panel.contains(document.activeElement)) returnTo.current?.focus?.({ preventScroll: true });
    const t = setTimeout(() => setMounted(false), SHEET_CLOSE_MS + 40);
    return () => clearTimeout(t);
  }, [open]);

  useEffect(() => {
    if (shown) panelRef.current?.focus({ preventScroll: true });
  }, [shown]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open && !mounted) return null;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const panel = panelRef.current;
    if (!panel || !open) return;
    drag.current = { start: e.clientY, t: performance.now(), d: 0, size: panel.offsetHeight };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // pointer capture is best effort
    }
    panel.classList.add('is-dragging');
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const panel = panelRef.current;
    if (!drag.current || !panel) return;
    let d = e.clientY - drag.current.start;
    if (d < 0) d *= 0.2; // rubber band past the open edge
    drag.current.d = d;
    panel.style.translate = `0 ${d}px`;
  };
  const endDrag = () => {
    const panel = panelRef.current;
    const g = drag.current;
    drag.current = null;
    if (!g || !panel) return;
    const v = g.d / Math.max(1, performance.now() - g.t); // px per ms
    const threshold =
      parseFloat(getComputedStyle(panel).getPropertyValue('--sheet-threshold')) || 30;
    const close = g.d > (g.size * threshold) / 100 || v > 0.6;
    // Clear the drag in the same frame the state changes, so the close (or the
    // spring back) starts from where the finger let go.
    panel.classList.remove('is-dragging');
    panel.style.translate = '';
    if (close) {
      if (rootRef.current) rootRef.current.dataset.state = 'closed';
      onClose();
    }
  };

  return (
    <div ref={rootRef} className="t-sheet" data-state={open && shown ? 'open' : 'closed'}>
      <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="t-sheet-overlay cursor-default" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="t-sheet-panel w-full max-w-lg max-h-[92vh] overflow-y-auto bg-paper rounded-t-[28px] px-5 pb-7"
        style={{ paddingBottom: 'max(28px, env(safe-area-inset-bottom))' }}
      >
        <div
          className="t-sheet-grip -mx-5 pt-2.5 pb-2.5"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          aria-hidden="true"
        >
          <div className="w-10 h-[5px] rounded-full bg-[#CFCFDA] mx-auto" />
        </div>
        {open ? children : kept.current}
      </div>
    </div>
  );
}

/** Checkbox check: the path strokes in when its .t-check parent turns on (data-checked="true"). */
export function DrawnCheck({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 10.1668 10.1668"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M1 5.52L3.92 9.17L9.17 1" />
    </svg>
  );
}

/** Success check: fades, turns and settles into place while the check draws itself. */
export function SuccessCheck({ className }: { className?: string }) {
  return (
    <span className="t-success-check" data-state="in" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" style={{ strokeDasharray: 21, strokeDashoffset: 21 }} />
      </svg>
    </span>
  );
}

export function SheetHeader({
  id,
  title,
  subtitle,
  onBack,
  onClose
}: {
  id?: string;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2.5 min-h-[44px]">
      {onBack && (
        <RoundIconButton label="Back" onClick={onBack}>
          <ChevronLeft className="w-[18px] h-[18px]" strokeWidth={2.2} />
        </RoundIconButton>
      )}
      <div className="flex-1 min-w-0">
        <div id={id} className="text-xl font-bold">
          {title}
        </div>
        {subtitle && <div className="text-[13px] text-muted">{subtitle}</div>}
      </div>
      <RoundIconButton label="Close" onClick={onClose}>
        <X className="w-[18px] h-[18px]" strokeWidth={2.2} />
      </RoundIconButton>
    </div>
  );
}

/** Toast open / close: rises with a fade and cross-blur, leaves on a faster clock. */
export function Toast({ message }: { message: string | null }) {
  const kept = useRef<string | null>(message);
  if (message) kept.current = message;
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-[96px] z-[60] w-[calc(100%-40px)] max-w-md pointer-events-none">
      <div
        role="status"
        aria-live="polite"
        className={clsx(
          't-toast px-4 py-3.5 rounded-2xl bg-ink text-white text-sm font-medium text-center shadow-modal',
          message && 'is-open'
        )}
      >
        {message ? message : <span aria-hidden="true">{kept.current}</span>}
      </div>
    </div>
  );
}
