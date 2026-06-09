'use client';

import { shekel } from '@/lib/format';

export interface Slice {
  key: string;
  label: string;
  amount: number;
  color: string;
}

// Pure-SVG donut (no chart lib → tiny, offline, no hydration cost).
export default function Donut({
  slices,
  centerLabel,
  centerValue,
}: {
  slices: Slice[];
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = slices.reduce((a, s) => a + s.amount, 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  let offset = 0;

  if (total <= 0) {
    return (
      <div className="flex h-[150px] items-center justify-center text-sm text-bux-green/40">
        אין יציאות החודש
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative shrink-0">
        <svg width="150" height="150" viewBox="0 0 150 150" className="-rotate-90">
          <circle cx="75" cy="75" r={R} fill="none" stroke="#1E4D2B14" strokeWidth="18" />
          {slices.map((s) => {
            const frac = s.amount / total;
            const dash = frac * C;
            const el = (
              <circle
                key={s.key}
                cx="75"
                cy="75"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth="18"
                strokeDasharray={`${dash} ${C - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {centerValue && (
            <span className="display text-lg font-bold text-bux-green-dark nums">
              {centerValue}
            </span>
          )}
          {centerLabel && (
            <span className="text-[11px] text-bux-green/60">{centerLabel}</span>
          )}
        </div>
      </div>
      <ul className="flex-1 space-y-1.5 self-stretch">
        {slices.map((s) => (
          <li key={s.key} className="flex items-center gap-2 text-[13px]">
            <span
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ background: s.color }}
            />
            <span className="flex-1 text-bux-green-dark/80">{s.label}</span>
            <span className="display nums font-semibold text-bux-green-dark">
              {shekel(s.amount)}
            </span>
            <span className="w-9 text-left text-[11px] text-bux-green/50 nums">
              {Math.round((s.amount / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
