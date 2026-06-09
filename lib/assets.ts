// ── Gal's savings / pension portfolio (the "💎 הון פרטי" module) ───────────
// From the יסודות agency report, נכון 2026-06-09. Total ≈ ₪370,863.
// This is accumulated NET WORTH (a snapshot), kept separate from the monthly
// cash-flow books — but it's the same thing the in-app "חיסכון פרטי" gauge
// tracks contributions toward.

import { AssetAccount, AssetType, AppData } from './types';

export const ASSET_TYPE_LABEL: Record<AssetType, string> = {
  pension: 'קרן פנסיה',
  provident: 'קופת גמל',
  study: 'קרן השתלמות',
  investment: 'גמל להשקעה',
  risk: 'ביטוח / סיכון',
};

export const ASSET_TYPE_COLOR: Record<AssetType, string> = {
  provident: '#1E4D2B',
  study: '#E6A100',
  investment: '#3B82C4',
  pension: '#2D6B3D',
  risk: '#8A5A2B',
};

export const ASSET_TYPE_ORDER: AssetType[] = [
  'provident',
  'study',
  'investment',
  'pension',
  'risk',
];

const AS_OF = '2026-06-09';
let n = 0;
const id = () => `as_${(n += 1)}`;

function a(
  type: AssetType,
  company: string,
  policy: string,
  balance: number,
  active: boolean,
  source: string,
  yearDeposit = 0,
  hasLoan = false,
  notes = '',
): AssetAccount {
  return { id: id(), type, company, policy, balance, active, source, yearDeposit, hasLoan, notes, asOf: AS_OF, createdAt: 0 };
}

export function buildAssets(): AssetAccount[] {
  return [
    // קרן פנסיה
    a('pension', 'הפניקס', '2276862089-2', 16707, true, 'עצמאי', 0, false, 'מקיפה לבני 50 ומטה + עוקב S&P500'),
    // קופת גמל
    a('provident', 'הפניקס', '1-913-592757-0', 142464, true, 'שכיר', 0, false, 'לבני 50 ₪64,366 + מחקה S&P500 ₪78,098'),
    a('provident', 'הפניקס', '1-916-413148-0', 8806, false, 'משרד ראש הממשלה', 0, false, ''),
    a('provident', 'הפניקס', '1-916-413152-0', 35245, false, 'מכון וינגייט', 0, false, ''),
    a('provident', 'הפניקס', '1-916-413199-0', 35792, false, 'מכון וינגייט לחינוך', 0, false, ''),
    // קרן השתלמות
    a('study', 'הפניקס', '7-255-671385-0', 17514, false, 'מכון וינגייט', 0, false, ''),
    a('study', 'הפניקס', '7-907-181988-0', 7149, false, 'שכיר', 0, false, 'מחקה S&P500'),
    a('study', 'הפניקס', '7-913-606735-0', 69270, true, 'שכיר', 0, true, 'מחקה S&P500 · נלקחה הלוואה'),
    a('study', 'הפניקס', '7-926-017855-0', 18824, true, 'עצמאי', 1500, false, 'מסלול מניות · הפקדה דרך העסק (₪1,500)'),
    // גמל להשקעה
    a('investment', 'הפניקס', '570-919-348181-0', 7379, true, 'עצמאי', 2564, false, 'מחקה S&P500'),
    a('investment', 'אלטשולר שחם', '42191003', 11713, false, 'עצמאי', 0, false, 'חיסכון פלוס כללי'),
  ];
}

// Ensure an AppData has an `assets` array. `undefined` → inject the known
// portfolio (one-time migration for books created before assets existed);
// an explicit [] is respected (user cleared it).
export function withAssets(data: AppData): AppData {
  if (Array.isArray(data.assets)) return data;
  return { ...data, assets: buildAssets() };
}

export interface AssetSummary {
  total: number;
  byType: { type: AssetType; amount: number; pct: number }[];
  byCompany: { company: string; amount: number }[];
  active: number;
  inactive: number;
  loans: number;
}

export function summarizeAssets(assets: AssetAccount[]): AssetSummary {
  const total = assets.reduce((s, x) => s + x.balance, 0);
  const typeMap = new Map<AssetType, number>();
  const compMap = new Map<string, number>();
  let active = 0;
  let inactive = 0;
  let loans = 0;
  for (const x of assets) {
    typeMap.set(x.type, (typeMap.get(x.type) || 0) + x.balance);
    compMap.set(x.company, (compMap.get(x.company) || 0) + x.balance);
    if (x.balance > 0) (x.active ? (active += x.balance) : (inactive += x.balance));
    if (x.hasLoan) loans += 1;
  }
  const byType = ASSET_TYPE_ORDER.filter((t) => (typeMap.get(t) || 0) > 0).map((t) => ({
    type: t,
    amount: typeMap.get(t) || 0,
    pct: total > 0 ? (typeMap.get(t) || 0) / total : 0,
  }));
  const byCompany = [...compMap.entries()]
    .map(([company, amount]) => ({ company, amount }))
    .sort((x, y) => y.amount - x.amount);
  return { total, byType, byCompany, active, inactive, loans };
}
