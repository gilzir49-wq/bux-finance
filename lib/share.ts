import { AppData } from './types';
import { computeMonth } from './finance';
import { monthLabel, shekel, pct } from './format';

// The app's own public URL, derived at runtime so shares always point at the
// live domain (github.io now, a custom domain later) with no code changes.
export function appUrl(): string {
  const fallback = 'https://gilzir49-wq.github.io/bux-finance/';
  if (typeof window === 'undefined') return fallback;
  const bp = process.env.NEXT_PUBLIC_BASE_PATH || '';
  return `${window.location.origin}${bp}/`;
}

// WhatsApp-friendly monthly summary (for sending to an accountant / partner).
export function buildMonthShareText(data: AppData, month: string): string {
  const r = computeMonth(data, month);
  return [
    `🦌 BUX כספים — סיכום ${monthLabel(month)}`,
    '',
    `הכנסה נטו: ${shekel(r.pnl.incomeNet)}`,
    `רווח תפעולי: ${shekel(r.pnl.operatingProfit)} (${pct(r.pnl.operatingMargin)})`,
    `רווח נקי אמיתי: ${shekel(r.pnl.netProfit)}`,
    `מע״מ נטו לתשלום: ${shekel(r.vat.net)}`,
    `מזומן שנשאר בפועל: ${shekel(r.bridge.cashRemaining)}`,
    `התעשרת החודש בכ-${shekel(r.bridge.gotRicher)}`,
    '',
    appUrl(),
  ].join('\n');
}

export function buildAppShareText(): string {
  return [
    '🦌 BUX כספים — ניהול פיננסי לעסק ולבית',
    'כל ההכנסות וההוצאות במקום אחד: הפרדה בין עסק לבית, רווח אמיתי, מע״מ ותזרים — חודש אחר חודש.',
    '',
    appUrl(),
  ].join('\n');
}

// Native share sheet with clipboard fallback. Returns how it was shared.
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && (navigator as any).share) {
    try {
      await (navigator as any).share({ text });
      return 'shared';
    } catch {
      /* user cancelled — fall through to copy */
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
