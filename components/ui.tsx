'use client';

import React, { useEffect } from 'react';
import { clsx } from 'clsx';
import { ChevronLeft, X } from 'lucide-react';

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
        'h-[54px] rounded-2xl bg-brand text-white text-base font-semibold disabled:opacity-50 active:bg-brand-dark transition-colors',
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
      className={clsx('h-[50px] rounded-2xl border border-line-field bg-white text-ink font-semibold', className)}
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
      className="w-10 h-10 shrink-0 rounded-full bg-line-soft text-ink flex items-center justify-center"
    >
      {children}
    </button>
  );
}

export function Stepper({
  value,
  onDown,
  onUp,
  downLabel,
  upLabel,
  valueClassName
}: {
  value: React.ReactNode;
  onDown: () => void;
  onUp: () => void;
  downLabel: string;
  upLabel: string;
  valueClassName?: string;
}) {
  const btn =
    'w-9 h-9 rounded-full border border-line-field bg-white text-brand text-lg leading-none flex items-center justify-center shrink-0';
  return (
    <div className="flex items-center gap-2.5">
      <button type="button" aria-label={downLabel} onClick={onDown} className={btn}>
        −
      </button>
      <span className={clsx('text-center font-bold', valueClassName ?? 'min-w-[58px]')}>{value}</span>
      <button type="button" aria-label={upLabel} onClick={onUp} className={btn}>
        +
      </button>
    </div>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  className
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      className={clsx('grid gap-1 p-1 rounded-xl bg-well', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map(o => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={clsx(
              'h-[38px] rounded-[9px] text-[13px] font-semibold transition-colors',
              on ? 'bg-white text-brand-dark shadow-subtle' : 'bg-transparent text-muted'
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Bottom sheet over the app. Closes on backdrop tap and Escape. */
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

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-[rgba(30,43,41,0.42)]">
      <button type="button" aria-label="Close" onClick={onClose} className="flex-1 cursor-default" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="w-full max-w-lg mx-auto max-h-[92vh] overflow-y-auto bg-paper rounded-t-[28px] px-5 pt-2.5 pb-7 animate-sheet-up"
        style={{ paddingBottom: 'max(28px, env(safe-area-inset-bottom))' }}
      >
        <div className="w-10 h-[5px] rounded-full bg-[#D8D0C2] mx-auto mb-2.5" />
        {children}
      </div>
    </div>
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

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed left-1/2 -translate-x-1/2 bottom-[96px] z-[60] w-[calc(100%-40px)] max-w-md px-4 py-3.5 rounded-2xl bg-ink text-white text-sm font-medium text-center shadow-modal"
    >
      {message}
    </div>
  );
}
