// ── Historical bank-account cash-flow (reverse-engineered from Mizrahi PDFs) ──
// Business account 230235 + personal 230227, monthly Jul 2025 → Apr 2026.
// Amounts are end-of-month figures: `out` stored positive, `net`/`end` signed.
// This powers the trend + forecast dashboard — the "learn for the future" view.

export interface BankMonth {
  month: string; // YYYY-MM
  label: string; // Hebrew
  bizIn: number;
  bizOut: number;
  bizNet: number;
  bizEnd: number; // end-of-month balance (overdraft if negative)
  perIn: number;
  perOut: number;
  perNet: number;
  perEnd: number;
}

export const BANK_HISTORY: BankMonth[] = [
  { month: '2025-07', label: 'יולי 25', bizIn: 101357, bizOut: 88964, bizNet: 12393, bizEnd: 12375, perIn: 52800, perOut: 58982, perNet: -6182, perEnd: -6200 },
  { month: '2025-08', label: 'אוג׳ 25', bizIn: 121585, bizOut: 153691, bizNet: -32106, bizEnd: -19731, perIn: 14690, perOut: 14307, perNet: 383, perEnd: -5817 },
  { month: '2025-09', label: 'ספט׳ 25', bizIn: 163808, bizOut: 142728, bizNet: 21080, bizEnd: 1350, perIn: 7296, perOut: 9124, perNet: -1828, perEnd: -7646 },
  { month: '2025-10', label: 'אוק׳ 25', bizIn: 139699, bizOut: 127489, bizNet: 12210, bizEnd: 13559, perIn: 22083, perOut: 14698, perNet: 7385, perEnd: -261 },
  { month: '2025-11', label: 'נוב׳ 25', bizIn: 122616, bizOut: 170361, bizNet: -47745, bizEnd: -34186, perIn: 9888, perOut: 17267, perNet: -7379, perEnd: -7640 },
  { month: '2025-12', label: 'דצמ׳ 25', bizIn: 133393, bizOut: 134986, bizNet: -1593, bizEnd: -35779, perIn: 26852, perOut: 42083, perNet: -15231, perEnd: -22871 },
  { month: '2026-01', label: 'ינו׳ 26', bizIn: 133091, bizOut: 147936, bizNet: -14845, bizEnd: -50624, perIn: 47875, perOut: 23282, perNet: 24593, perEnd: 1722 },
  { month: '2026-02', label: 'פבר׳ 26', bizIn: 140646, bizOut: 127420, bizNet: 13226, bizEnd: -37398, perIn: 7321, perOut: 14682, perNet: -7361, perEnd: -5639 },
  { month: '2026-03', label: 'מרץ 26', bizIn: 122370, bizOut: 145282, bizNet: -22912, bizEnd: -60311, perIn: 13456, perOut: 16860, perNet: -3403, perEnd: -9042 },
  { month: '2026-04', label: 'אפר׳ 26', bizIn: 115108, bizOut: 132896, bizNet: -17788, bizEnd: -78099, perIn: 13201, perOut: 20255, perNet: -7054, perEnd: -16096 },
];

export interface TrendStats {
  bizAvgNet: number; // avg monthly net (business)
  perAvgNet: number;
  bizStart: number;
  bizEndNow: number;
  perEndNow: number;
  bizForecast3: number; // projected business end balance in 3 months
  monthsCount: number;
}

export function trendStats(): TrendStats {
  const h = BANK_HISTORY;
  const n = h.length;
  const bizAvgNet = h.reduce((s, m) => s + m.bizNet, 0) / n;
  const perAvgNet = h.reduce((s, m) => s + m.perNet, 0) / n;
  const bizEndNow = h[n - 1].bizEnd;
  return {
    bizAvgNet,
    perAvgNet,
    bizStart: 0,
    bizEndNow,
    perEndNow: h[n - 1].perEnd,
    bizForecast3: bizEndNow + bizAvgNet * 3,
    monthsCount: n,
  };
}
