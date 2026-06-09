// LocalStorage persistence — the single source of truth. All reads/writes go
// through here. On first run we seed a realistic demo month (clearly flagged)
// so the app is never an empty screen (spec §7 "מצב גיבוי").

import { AppData, Expense, Income, BankSnapshot, ExpenseCategory } from './types';
import { vatFromGross } from './finance';
import { EXPENSE_CATEGORIES } from './categories';
import { buildRealData } from './seed-real';
import { withAssets } from './assets';

// v2 = switch first-load seed from demo to Gal's real May–June 2026 data.
const KEY = 'bux_finance_v2';

function isBrowser() {
  return typeof window !== 'undefined' && !!window.localStorage;
}

// Simple unique id without external deps.
let idc = 0;
export function uid(prefix = 'x'): string {
  idc += 1;
  return `${prefix}_${Date.now().toString(36)}_${idc}_${Math.floor(performance.now() % 100000)}`;
}

export function loadData(): AppData {
  if (!isBrowser()) return emptyData();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      const seeded = buildRealData();
      window.localStorage.setItem(KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as AppData;
    return withAssets({
      expenses: parsed.expenses || [],
      income: parsed.income || [],
      banks: parsed.banks || [],
      assets: parsed.assets, // undefined → withAssets injects the portfolio
      isDemo: !!parsed.isDemo,
    } as AppData);
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData) {
  if (!isBrowser()) return;
  window.localStorage.setItem(KEY, JSON.stringify(data));
}

function emptyData(): AppData {
  return { expenses: [], income: [], banks: [], assets: [], isDemo: false };
}

// Start fresh — wipe everything.
export function resetData(): AppData {
  const d = emptyData();
  saveData(d);
  return d;
}

// Re-load Gal's real May–June 2026 dataset (overwrites current data).
export function loadRealData(): AppData {
  const d = buildRealData();
  saveData(d);
  return d;
}

// ── JSON backup (download / restore) ──
export function exportBackup(data: AppData) {
  if (typeof window === 'undefined') return;
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BUX-כספים-גיבוי.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function importBackup(json: string): AppData | null {
  try {
    const parsed = JSON.parse(json) as AppData;
    if (!Array.isArray(parsed.expenses) || !Array.isArray(parsed.income)) return null;
    const data: AppData = withAssets({
      expenses: parsed.expenses,
      income: parsed.income,
      banks: parsed.banks || [],
      assets: parsed.assets,
      isDemo: false,
    } as AppData);
    saveData(data);
    return data;
  } catch {
    return null;
  }
}

// Build an Expense with VAT auto-computed (spec §5.1 + §4 defaults).
export function makeExpense(
  partial: Omit<Expense, 'id' | 'kind' | 'vatInput' | 'createdAt'>,
): Expense {
  return {
    ...partial,
    id: uid('e'),
    kind: 'expense',
    vatInput: partial.hasVat ? vatFromGross(partial.amount) : 0,
    createdAt: Date.now(),
  };
}

export function makeIncome(
  partial: Omit<Income, 'id' | 'kind' | 'createdAt'>,
): Income {
  return {
    id: uid('i'),
    kind: 'income',
    createdAt: Date.now(),
    ...partial,
  };
}

export function makeBank(
  partial: Omit<BankSnapshot, 'id' | 'createdAt'>,
): BankSnapshot {
  return { id: uid('b'), createdAt: Date.now(), ...partial };
}

// ── Demo seed: a realistic CrossFit BUX month (מאי 2026) ──
// Income ≈ ₪123,900 (net ₪105,000), operating margin ≈ 46% — matches the
// spec's sanity-check (§10). Demonstrates VAT, owner draw, savings, loans,
// home split, a late income and a late/missing-receipt expense.
function seedDemo(): AppData {
  const M = '2026-05';
  const e = (
    name: string,
    amount: number,
    category: ExpenseCategory,
    scope: 'business' | 'home',
    extra: Partial<Expense> = {},
  ): Expense => {
    const hasVat = extra.hasVat ?? EXPENSE_CATEGORIES[category].vatDefault;
    return {
      id: uid('e'),
      kind: 'expense',
      name,
      amount,
      hasVat,
      vatInput: hasVat ? vatFromGross(amount) : 0,
      category,
      scope,
      frequency: extra.frequency ?? 'monthly',
      payDate: extra.payDate ?? `${M}-04`,
      month: M,
      vendor: extra.vendor ?? '',
      method: extra.method ?? 'transfer',
      status: extra.status ?? 'paid',
      receipt: extra.receipt ?? 'received',
      notes: extra.notes ?? '',
      createdAt: Date.now(),
    };
  };
  const inc = (
    name: string,
    amount: number,
    type: Income['type'],
    extra: Partial<Income> = {},
  ): Income => ({
    id: uid('i'),
    kind: 'income',
    name,
    amount,
    type,
    scope: 'business',
    payDate: extra.payDate ?? `${M}-30`,
    month: M,
    status: extra.status ?? 'received',
    method: extra.method ?? 'transfer',
    isOwnerCashDraw: extra.isOwnerCashDraw ?? false,
    notes: extra.notes ?? '',
    createdAt: Date.now(),
  });

  const income: Income[] = [
    inc('מנויים חודשיים', 95000, 'subscription'),
    inc('כרטיסיות ו-Drop-in', 6000, 'subscription'),
    inc('תשלום מנוי שטרם נגבה', 2400, 'subscription', { status: 'late' }),
    inc('סדנת Hyrox', 6500, 'event', { status: 'expected' }),
    inc('מכירת חולצות וציוד', 4000, 'product'),
    inc('מזומן שנמשך ישירות לבעלים', 10000, 'subscription', {
      isOwnerCashDraw: true,
      method: 'cash',
      notes: 'נרשם בשקיפות מלאה — הכנסת עסק + משיכת בעלים מקבילה.',
    }),
  ];

  const expenses: Expense[] = [
    // operating
    e('שכירות המקום', 18880, 'rent', 'business', { vendor: 'בעל הנכס' }),
    e('משכורות מאמנים', 28000, 'salaries', 'business', { payDate: `${M}-09` }),
    e('ציוד מתכלה וספקים', 4720, 'suppliers', 'business', {
      status: 'late',
      receipt: 'missing',
      vendor: 'ספורט-דיל',
    }),
    e('קמפיין פייסבוק/אינסטגרם', 3540, 'marketing', 'business'),
    e('תוכנת ניהול מנויים', 1180, 'software', 'business', { vendor: 'Arbox' }),
    e('חשמל ומים', 2360, 'utilities', 'business'),
    e('ביטוח עסק', 1500, 'insurance', 'business'),
    e('עמלות בנק', 400, 'bankfees', 'business'),
    e('שונות', 600, 'other', 'business'),
    // taxes
    e('מקדמות מס הכנסה', 7000, 'taxes', 'business', { payDate: `${M}-15` }),
    e('ביטוח לאומי', 2500, 'taxes', 'business', { payDate: `${M}-15` }),
    // loans
    e('ריבית הלוואת ציוד', 1200, 'loan_interest', 'business'),
    e('החזר קרן הלוואת ציוד', 3000, 'loan_principal', 'business'),
    // owner / savings / vat
    e('משיכת בעלים', 4000, 'owner_draw', 'business', { method: 'transfer' }),
    e('קרן השתלמות (דרך העסק)', 2000, 'savings', 'business'),
    e('תשלום מע״מ למדינה', 14000, 'vat_payment', 'business', { payDate: `${M}-15` }),
    // home
    e('מחיה, סופר וכלכלת הבית', 9000, 'purchases', 'home'),
    e('חשבונות בית (חשמל/ארנונה/נט)', 2200, 'utilities', 'home', { hasVat: false }),
    e('דלק ורכב פרטי', 1800, 'vehicle', 'home'),
    e('חיסכון — קופת גמל פרטית', 1500, 'savings', 'home'),
    e('משכנתא — קרן', 2500, 'loan_principal', 'home'),
    e('משכנתא — ריבית', 1500, 'loan_interest', 'home'),
  ];

  const banks: BankSnapshot[] = [
    makeBank({ account: 'business', balance: 12500, date: `${M}-20`, notes: '' }),
    makeBank({ account: 'personal', balance: 3200, date: `${M}-20`, notes: '' }),
    makeBank({ account: 'personal2', balance: -1800, date: `${M}-20`, notes: 'מינוס בעו״ש' }),
  ];

  return { expenses, income, banks, assets: [], isDemo: true };
}
