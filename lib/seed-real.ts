// ── Gal's real CrossFit BUX data: May + June 2026 ──────────────────────────
// Entered from his books. CFO treatment applied where his label differs from
// the financial reality (spec §4):
//   • "משכורת בעלים" / "משיכת בעלים" → owner_draw (not an operating cost)
//   • "קרן השתלמות" / "קופות גמל" → savings (private equity, not an expense)
//   • "החזר הלוואה - אמא" → loan_principal (debt reduction, not an expense)
//   • "מע״מ תשלום (2/3)" → vat_payment (transfer to the state, not a tax)
// Note: the ₪3,200 cash income (מזומן מאי) is recorded as normal income AND a
// matching ₪3,200 owner cash draw on the expense side — the transparent
// double-entry from the spec, so it is NOT also flagged isOwnerCashDraw.

import {
  AppData,
  Expense,
  Income,
  ExpenseCategory,
  IncomeType,
  PayMethod,
  Scope,
} from './types';
import { vatFromGross } from './finance';
import { buildAssets } from './assets';

let n = 0;
const id = (p: string) => `${p}_${(n += 1)}`;

type ERow = [
  name: string,
  amount: number,
  vat: boolean,
  category: ExpenseCategory,
  method: PayMethod,
  payDate: string,
];

function exp(rows: ERow[], scope: Scope, month: string): Expense[] {
  return rows.map(([name, amount, hasVat, category, method, payDate]) => ({
    id: id('re'),
    kind: 'expense',
    name,
    amount,
    hasVat,
    vatInput: hasVat ? vatFromGross(amount) : 0,
    category,
    scope,
    frequency: 'variable',
    payDate,
    month,
    vendor: '',
    method,
    status: 'paid',
    receipt: 'received',
    notes: '',
    createdAt: 0,
  }));
}

type IRow = [name: string, amount: number, type: IncomeType, method: PayMethod, payDate: string];
function inc(rows: IRow[], month: string): Income[] {
  return rows.map(([name, amount, type, method, payDate]) => ({
    id: id('ri'),
    kind: 'income',
    name,
    amount,
    type,
    scope: 'business' as Scope,
    payDate,
    month,
    status: 'received',
    method,
    isOwnerCashDraw: false,
    notes: '',
    createdAt: 0,
  }));
}

export function buildRealData(): AppData {
  // ── Income — May 2026 (activity month = May even when banked in June) ──
  const incomeMay = inc(
    [
      ['הכנסות מאי - ריכוז (מנויים/אימונים)', 118215, 'subscription', 'transfer', '2026-05-31'],
      ['מנויים - תקבול 1 (נגבה מאי)', 1220, 'subscription', 'transfer', '2026-06-05'],
      ['מנויים - תקבול 2 (נגבה מאי)', 264, 'subscription', 'transfer', '2026-06-05'],
      ['מנויים - תקבול 3 (נגבה מאי)', 984, 'subscription', 'transfer', '2026-06-05'],
      ['מזומן מאי (1)', 1200, 'other', 'cash', '2026-05-31'],
      ['מזומן מאי (2)', 2000, 'other', 'cash', '2026-05-31'],
    ],
    '2026-05',
  );

  // ── Business expenses — May 2026 ──
  const bizMay = exp(
    [
      // שכר ומאמנים
      ['שיר לוי - משכורת', 6680, false, 'salaries', 'transfer', '2026-06-04'],
      ['רחל זוהר - משכורת', 8000, false, 'salaries', 'transfer', '2026-06-04'],
      ['אמיר זוהר - מאמן מחליף', 400, false, 'salaries', 'transfer', '2026-06-04'],
      ['טל דרזי - משכורת', 2900, false, 'salaries', 'transfer', '2026-06-04'],
      ['פיני - אימונים (42 שע׳)', 5947.2, true, 'salaries', 'transfer', '2026-06-04'],
      ['שקד סלטון - יוגה', 800, false, 'salaries', 'transfer', '2026-06-04'],
      ['נדב מור - אימונים (26 שע׳)', 3540, false, 'salaries', 'transfer', '2026-06-04'],
      ['טלי פלט - משכורת', 300, false, 'salaries', 'transfer', '2026-06-04'],
      ['גל זוהר - משכורת בעלים', 7000, false, 'owner_draw', 'transfer', '2026-05-10'],
      ['משיכת בעלים - מזומן', 3200, false, 'owner_draw', 'cash', '2026-05-31'],
      // קבוע / תפעול
      ['שכירות המקום', 20204, true, 'rent', 'standing', '2026-05-15'],
      ['ניהול מדיה', 10000, true, 'marketing', 'transfer', '2026-05-10'],
      ['קרן השתלמות - חיסכון (גל)', 1500, false, 'savings', 'standing', '2026-05-31'],
      ['החזר הלוואה חודשי - אמא', 3000, false, 'loan_principal', 'transfer', '2026-05-01'],
      // כרטיסי אשראי עסק
      ["קרוספיט גרין ביץ׳ / ישראל", 118, true, 'suppliers', 'credit', '2026-05-31'],
      ['Apple - תוכנה', 39, true, 'software', 'credit', '2026-05-31'],
      ['Spotify - תוכנה', 33, true, 'software', 'credit', '2026-05-31'],
      ['ציוד מושכר - תשלום לספק', 1136, true, 'equipment', 'credit', '2026-05-31'],
      ['Upgrade 360 - תוכנה', 708, true, 'software', 'credit', '2026-05-31'],
      ['Prime Motion - ציוד (1/2)', 550, true, 'equipment', 'credit', '2026-05-31'],
      ['Apple אחסון - תוכנה', 269, true, 'software', 'credit', '2026-05-31'],
      ['תכנית אימוני קרוספיט - חודשי', 118, true, 'software', 'credit', '2026-05-31'],
      ['פוליבה טואלטיקה', 500, true, 'suppliers', 'credit', '2026-05-31'],
      ['פנגו - חניונים', 32, true, 'vehicle', 'credit', '2026-05-31'],
      ['פניקס - חיים ובריאות', 508, false, 'insurance', 'credit', '2026-05-31'],
      ['פניקס - חיים ובריאות (2)', 72, false, 'insurance', 'credit', '2026-05-31'],
      ['ביזיבוקס - תוכנה', 193, true, 'software', 'credit', '2026-05-31'],
      ['פנגו - חניות', 35, true, 'vehicle', 'credit', '2026-05-31'],
      ['דמי כרטיס', 35, false, 'bankfees', 'credit', '2026-05-31'],
      ['פרסום מטא', 250, true, 'marketing', 'credit', '2026-05-31'],
      ['ארבוקס - תוכנה', 796, true, 'software', 'credit', '2026-05-31'],
      ['מס הכנסה', 12910, false, 'taxes', 'credit', '2026-05-31'],
      ['ריבית גישור', 86, false, 'bankfees', 'credit', '2026-05-31'],
      ['פרטנר - אינטרנט', 309, true, 'utilities', 'credit', '2026-05-31'],
      ['פייסבוק - פרסום מטא', 250, true, 'marketing', 'credit', '2026-05-31'],
      ['תשלום זכיינות לקרוספיט', 1113, true, 'suppliers', 'credit', '2026-05-31'],
      ['Microsoft - תוכנה', 18, true, 'software', 'credit', '2026-05-31'],
      ['ביטוח לאומי - מקדמות', 7574, false, 'taxes', 'credit', '2026-05-31'],
      ['פייסבוק - פרסום מטא (2)', 20, true, 'marketing', 'credit', '2026-05-31'],
      ['מע״מ - תשלום (2 מתוך 3)', 7119, false, 'vat_payment', 'credit', '2026-05-31'],
      ['ייעוץ פיננסי (4/12)', 909, true, 'suppliers', 'credit', '2026-05-31'],
      ['ייעוץ פיננסי (5/12)', 909, true, 'suppliers', 'credit', '2026-05-31'],
      ['תמי 4 (9/24)', 137, true, 'equipment', 'credit', '2026-05-31'],
    ],
    'business',
    '2026-05',
  );

  // ── Home expenses — May 2026 ──
  const homeMay = exp(
    [
      ['חניון תל אביב', 26, false, 'vehicle', 'credit', '2026-05-31'],
      ['ביטוח ישיר - ביטוח רכב', 218, false, 'insurance', 'credit', '2026-05-31'],
      ['מחסני מזון חינם פלוס - קניות', 850, false, 'purchases', 'credit', '2026-05-31'],
      ['ארוחת צהריים בעבודה', 110, false, 'other', 'credit', '2026-05-31'],
      ['כביש 6', 127, false, 'vehicle', 'credit', '2026-05-31'],
      ['חידוש רישיון רכב', 1622, false, 'vehicle', 'credit', '2026-05-31'],
      ['נוי השדה - ירקות', 20, false, 'purchases', 'credit', '2026-05-31'],
      ['קניות לבית', 86, false, 'purchases', 'credit', '2026-05-31'],
      ['ביטוח חובה (1/12)', 156, false, 'insurance', 'credit', '2026-05-31'],
      ['אלונית', 25, false, 'purchases', 'credit', '2026-05-31'],
      ['דלק', 300, false, 'vehicle', 'credit', '2026-05-31'],
      ['חנות נוחות - גני חוגה', 28, false, 'other', 'credit', '2026-05-31'],
      ['מים לטיול - גני חוגה', 45, false, 'other', 'credit', '2026-05-31'],
      ['גבינות (רחל)', 108, false, 'purchases', 'credit', '2026-05-31'],
      ['ספר (ללביא)', 94, false, 'other', 'credit', '2026-05-31'],
      ['חינאווי - בשר ועוף', 250, false, 'purchases', 'credit', '2026-05-31'],
      ['תחרות קרוספיט', 150, false, 'other', 'credit', '2026-05-31'],
      ['ליברה - ביטוח (חיוב 3/10)', 300, false, 'insurance', 'credit', '2026-05-31'],
      ['ליברה - ביטוח (3/10)', 159, false, 'insurance', 'credit', '2026-05-31'],
      ['עמותת שחף - גן (לביא)', 882, false, 'other', 'credit', '2026-05-31'],
      ['Netflix', 32, false, 'other', 'credit', '2026-05-31'],
      ['רשות הטבע והגנים - טיול', 48, false, 'other', 'credit', '2026-05-31'],
      ['חברת החשמל - בית', 523, false, 'utilities', 'credit', '2026-05-31'],
      ['קרן מכבי - בריאות וביטוח', 119, false, 'insurance', 'credit', '2026-05-31'],
      ['קופות גמל להשקעה (גל)', 2500, false, 'savings', 'standing', '2026-05-31'],
    ],
    'home',
    '2026-05',
  );

  // ── Business expenses — June 2026 ──
  const bizJune = exp(
    [
      ['החזר הלוואה חודשי - אמא', 3000, false, 'loan_principal', 'transfer', '2026-06-07'],
      ['ישיבת צוות - מזומן', 200, false, 'other', 'cash', '2026-06-07'],
      ['חולצות מועדון - RFA', 1612, true, 'marketing', 'credit', '2026-06-08'],
    ],
    'business',
    '2026-06',
  );

  // ── Home expenses — June 2026 ──
  const homeJune = exp(
    [
      ['ביקור גנטיקאי (עמנואל) - רפואי', 350, false, 'other', 'credit', '2026-06-07'],
      ['דלק (רחל) - מזומן', 400, false, 'vehicle', 'cash', '2026-06-07'],
      ['שכר דירה (בית)', 6200, false, 'rent', 'check', '2026-06-09'],
    ],
    'home',
    '2026-06',
  );

  const banks = [
    {
      id: id('rb'),
      account: 'business' as const,
      balance: 1830.95,
      date: '2026-06-04',
      notes: 'חשבון העסק 529-230235',
      createdAt: 0,
    },
    {
      id: id('rb'),
      account: 'personal' as const,
      balance: -21946.13,
      date: '2026-06-03',
      notes: 'חשבון אישי גל 529-230227',
      createdAt: 0,
    },
  ];

  return {
    income: incomeMay,
    expenses: [...bizMay, ...homeMay, ...bizJune, ...homeJune],
    banks,
    assets: buildAssets(),
    isDemo: false,
  };
}
