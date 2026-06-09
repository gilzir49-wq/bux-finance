'use client';

import * as React from 'react';
import { shekel } from '@/lib/format';

// Money value, colored: positive green, negative red, zero neutral.
export function Money({
  value,
  className = '',
  signed = false,
  strong = false,
}: {
  value: number;
  className?: string;
  signed?: boolean; // force a leading + for positives
  strong?: boolean;
}) {
  const neg = Math.round(value) < 0;
  const zero = Math.round(value) === 0;
  const color = zero ? 'text-bux-green-dark/60' : neg ? 'text-neg' : 'text-pos';
  const prefix = signed && !neg && !zero ? '+' : '';
  return (
    <span
      className={`display nums ${color} ${strong ? 'font-bold' : 'font-semibold'} ${className}`}
    >
      {prefix}
      {shekel(value)}
    </span>
  );
}

// A label / value row used throughout the financial cards.
export function Row({
  label,
  value,
  sub,
  strong = false,
  muted = false,
  indent = false,
  divider = false,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  strong?: boolean;
  muted?: boolean;
  indent?: boolean;
  divider?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-3 py-1.5 ${
        divider ? 'border-t border-bux-green/10 pt-2.5 mt-1' : ''
      }`}
    >
      <div className={`${indent ? 'pr-3' : ''} min-w-0`}>
        <span
          className={`text-[14px] ${
            strong ? 'font-bold text-bux-green-dark' : muted ? 'text-bux-green-dark/55' : 'text-bux-green-dark/80'
          }`}
        >
          {label}
        </span>
        {sub && <div className="text-[11px] text-bux-green-dark/45">{sub}</div>}
      </div>
      <div className="shrink-0 text-left">{value}</div>
    </div>
  );
}

export function Card({
  children,
  className = '',
  title,
  icon,
  right,
}: {
  children: React.ReactNode;
  className?: string;
  title?: React.ReactNode;
  icon?: React.ReactNode;
  right?: React.ReactNode;
}) {
  return (
    <section
      className={`print-block rounded-3xl bg-white p-4 shadow-card hairline animate-fade-up ${className}`}
    >
      {title && (
        <header className="mb-3 flex items-center gap-2">
          {icon && <span className="text-bux-green">{icon}</span>}
          <h2 className="flex-1 text-[15px] font-extrabold text-bux-green-dark">{title}</h2>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

// Small badge / pill.
export function Pill({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'good' | 'bad' | 'warn' | 'brand';
}) {
  const tones: Record<string, string> = {
    neutral: 'bg-bux-green/8 text-bux-green-dark/70',
    good: 'bg-pos/12 text-pos',
    bad: 'bg-neg/12 text-neg',
    warn: 'bg-bux-yellow/25 text-bux-green-dark',
    brand: 'bg-bux-green text-white',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}
