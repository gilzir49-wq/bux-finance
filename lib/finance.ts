// ── The CFO brain ─────────────────────────────────────────────────────────
// All the financial logic from the spec lives here: VAT extraction, the
// monthly P&L, the VAT-vs-state account, and the profit→cash bridge. Pure
// functions over the stored data; the UI just renders what these return.

import {
  AppData,
  Expense,
  Income,
  VAT_RATE,
  ExpenseCategory,
  Scope,
} from './types';
import { treatmentOf } from './categories';

const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

// §5.1 — VAT embedded in a gross (VAT-inclusive) amount.
export function vatFromGross(gross: number): number {
  return gross * (VAT_RATE / (1 + VAT_RATE)); // gross × 0.18/1.18
}
export function netFromGross(gross: number): number {
  return gross / (1 + VAT_RATE); // gross / 1.18
}

// ── filtering helpers ──
function monthExpenses(data: AppData, month: string, scope?: Scope): Expense[] {
  return data.expenses.filter(
    (e) => e.month === month && (!scope || e.scope === scope),
  );
}
function monthIncome(data: AppData, month: string, scope?: Scope): Income[] {
  return data.income.filter(
    (i) => i.month === month && (!scope || i.scope === scope),
  );
}

export interface PnL {
  incomeGross: number;
  incomeNet: number; // הכנסה נטו (בלי מע״מ)
  operatingGross: number;
  operatingVatInput: number;
  operatingNet: number; // עלויות תפעול נטו
  operatingProfit: number; // רווח תפעולי
  operatingMargin: number; // % מהמחזור
  taxes: number; // מס הכנסה + ביטוח לאומי
  loanInterest: number; // ריבית הלוואות
  netProfit: number; // רווח נקי אמיתי
}

export interface VatAccount {
  output: number; // מע״מ עסקאות
  input: number; // מע״מ תשומות
  net: number; // נטו לתשלום (חיובי = לשלם)
  paid: number; // שולם בפועל החודש
  stillToTransfer: number; // נותר להעביר למדינה
}

export interface CashBridge {
  netProfit: number;
  ownerDraw: number; // משיכת/משכורת בעלים
  savings: number; // חיסכון והשקעות (עסק+בית)
  homeLiving: number; // הוצאות בית (מחיה)
  loanPrincipal: number; // החזר קרן הלוואה (עסק+בית)
  vatHeld: number; // מע״מ שנגבה וטרם הועבר (+)
  cashRemaining: number; // מזומן שנשאר בפועל
  gotRicher: number; // "התעשרת החודש" = רווח נקי − הוצאות בית
}

export interface CashFlow {
  in: number;
  out: number;
  net: number;
  expectedIn: number; // תקבולים שטרם נכנסו
  plannedOut: number; // תשלומים שטרם יצאו
}

// Pie/donut slice of where business money goes out.
export interface OutflowSlice {
  key: string;
  label: string;
  amount: number;
  color: string;
}

export interface HomeView {
  in: number; // נכנס לבית (משיכות בעלים + הכנסות בית)
  living: number; // מחיה שוטפת
  savings: number; // חיסכון/השקעה (בית)
  loan: number; // החזר הלוואה (קרן+ריבית, בית)
  out: number;
  net: number;
  privateSavings: number; // 💎 חיסכון פרטי (קרן השתלמות+גמל, עסק+בית)
}

export interface MonthReport {
  month: string;
  pnl: PnL;
  vat: VatAccount;
  bridge: CashBridge;
  bizFlow: CashFlow;
  homeFlow: CashFlow;
  outflows: OutflowSlice[];
  home: HomeView;
  ownerCashDrawn: number; // מזומן שנמשך ישירות לבעלים (שקיפות)
  counts: { income: number; expense: number };
}

const OUTFLOW_COLORS = {
  operating: '#1E4D2B',
  taxes: '#C4321F',
  vat: '#E6A100',
  owner: '#2D6B3D',
  savings: '#3B82C4',
  loan: '#8A5A2B',
};

export function computeMonth(data: AppData, month: string): MonthReport {
  const bizExp = monthExpenses(data, month, 'business');
  const bizInc = monthIncome(data, month, 'business');
  const homeExp = monthExpenses(data, month, 'home');
  const homeInc = monthIncome(data, month, 'home');

  const byTreat = (exps: Expense[], t: string) =>
    exps.filter((e) => treatmentOf(e.category) === t);

  // ── §5.3 P&L (business) ──
  const incomeGross = sum(bizInc.map((i) => i.amount));
  const incomeNet = netFromGross(incomeGross);

  const operating = byTreat(bizExp, 'operating');
  const operatingGross = sum(operating.map((e) => e.amount));
  const operatingVatInput = sum(operating.map((e) => e.vatInput));
  const operatingNet = operatingGross - operatingVatInput;

  const operatingProfit = incomeNet - operatingNet;
  const operatingMargin = incomeNet > 0 ? operatingProfit / incomeNet : 0;

  const taxes = sum(byTreat(bizExp, 'tax').map((e) => e.amount));
  const loanInterestBiz = sum(byTreat(bizExp, 'loan_interest').map((e) => e.amount));
  const netProfit = operatingProfit - taxes - loanInterestBiz;

  const pnl: PnL = {
    incomeGross,
    incomeNet,
    operatingGross,
    operatingVatInput,
    operatingNet,
    operatingProfit,
    operatingMargin,
    taxes,
    loanInterest: loanInterestBiz,
    netProfit,
  };

  // ── §5.2 VAT account ──
  const vatOutput = vatFromGross(incomeGross);
  const vatInput = sum(bizExp.map((e) => e.vatInput));
  const vatNet = vatOutput - vatInput;
  const vatPaid = sum(byTreat(bizExp, 'vat_payment').map((e) => e.amount));
  const vat: VatAccount = {
    output: vatOutput,
    input: vatInput,
    net: vatNet,
    paid: vatPaid,
    stillToTransfer: vatNet - vatPaid,
  };

  // ── §5.4 profit → cash bridge ──
  const ownerDrawExp = sum(byTreat(bizExp, 'owner_draw').map((e) => e.amount));
  const ownerCashDrawn = sum(bizInc.filter((i) => i.isOwnerCashDraw).map((i) => i.amount));
  const ownerDraw = ownerDrawExp + ownerCashDrawn;

  const savingsBiz = sum(byTreat(bizExp, 'savings').map((e) => e.amount));
  const savingsHome = sum(byTreat(homeExp, 'savings').map((e) => e.amount));
  const savings = savingsBiz + savingsHome;

  const loanPrincipalBiz = sum(byTreat(bizExp, 'loan_principal').map((e) => e.amount));
  const loanPrincipalHome = sum(byTreat(homeExp, 'loan_principal').map((e) => e.amount));
  const loanPrincipal = loanPrincipalBiz + loanPrincipalHome;

  // home "living" = everything at home except savings & loan principal
  const homeLiving = sum(
    homeExp
      .filter((e) => !['savings', 'loan_principal'].includes(treatmentOf(e.category)))
      .map((e) => e.amount),
  );

  const vatHeld = vat.stillToTransfer;
  const cashRemaining =
    netProfit - ownerDraw - savings - homeLiving - loanPrincipal + vatHeld;
  const gotRicher = netProfit - homeLiving;

  const bridge: CashBridge = {
    netProfit,
    ownerDraw,
    savings,
    homeLiving,
    loanPrincipal,
    vatHeld,
    cashRemaining,
    gotRicher,
  };

  // ── §5.5 cashflow (actual cash: received / paid) ──
  const bizFlow = flowOf(bizInc, bizExp);
  // money into the home = owner draws (treated as received) + home income
  const homeFlow = homeFlowOf(homeInc, homeExp, ownerDraw);

  // ── outflow donut (business) ──
  const loanOut = loanPrincipalBiz + loanInterestBiz;
  const outflowsRaw: OutflowSlice[] = [
    { key: 'operating', label: 'תפעול ושכר', amount: operatingNet, color: OUTFLOW_COLORS.operating },
    { key: 'taxes', label: 'מסים', amount: taxes, color: OUTFLOW_COLORS.taxes },
    { key: 'vat', label: 'מע״מ למדינה', amount: vatPaid, color: OUTFLOW_COLORS.vat },
    { key: 'owner', label: 'משיכת בעלים', amount: ownerDraw, color: OUTFLOW_COLORS.owner },
    { key: 'savings', label: 'חיסכון', amount: savingsBiz, color: OUTFLOW_COLORS.savings },
    { key: 'loan', label: 'החזר הלוואה', amount: loanOut, color: OUTFLOW_COLORS.loan },
  ];
  const outflows = outflowsRaw.filter((s) => s.amount > 0.5);

  // ── home view ──
  const homeIncomeAmt = sum(homeInc.map((i) => i.amount));
  const homeLoan = sum(
    homeExp
      .filter((e) => ['loan_principal', 'loan_interest'].includes(treatmentOf(e.category)))
      .map((e) => e.amount),
  );
  const home: HomeView = {
    in: ownerDraw + homeIncomeAmt,
    living: homeLiving - sum(byTreat(homeExp, 'loan_interest').map((e) => e.amount)),
    savings: savingsHome,
    loan: homeLoan,
    out: homeLiving + savingsHome + loanPrincipalHome,
    net: ownerDraw + homeIncomeAmt - (homeLiving + savingsHome + loanPrincipalHome),
    privateSavings: savings,
  };

  return {
    month,
    pnl,
    vat,
    bridge,
    bizFlow,
    homeFlow,
    outflows,
    home,
    ownerCashDrawn,
    counts: { income: bizInc.length + homeInc.length, expense: bizExp.length + homeExp.length },
  };
}

function flowOf(inc: Income[], exp: Expense[]): CashFlow {
  const inNow = sum(inc.filter((i) => i.status === 'received').map((i) => i.amount));
  const outNow = sum(exp.filter((e) => e.status === 'paid').map((e) => e.amount));
  const expectedIn = sum(
    inc.filter((i) => i.status !== 'received').map((i) => i.amount),
  );
  const plannedOut = sum(
    exp.filter((e) => e.status !== 'paid').map((e) => e.amount),
  );
  return { in: inNow, out: outNow, net: inNow - outNow, expectedIn, plannedOut };
}

function homeFlowOf(inc: Income[], exp: Expense[], ownerDraw: number): CashFlow {
  const incHome = sum(inc.filter((i) => i.status === 'received').map((i) => i.amount));
  const outNow = sum(exp.filter((e) => e.status === 'paid').map((e) => e.amount));
  const inNow = ownerDraw + incHome; // owner draws fund the home
  const plannedOut = sum(exp.filter((e) => e.status !== 'paid').map((e) => e.amount));
  return { in: inNow, out: outNow, net: inNow - outNow, expectedIn: 0, plannedOut };
}

// ── §6.2 duplicate detection ──
export interface DupGroup {
  amount: number;
  kind: 'income' | 'expense';
  scope: Scope;
  items: { id: string; name: string }[];
}
export function findDuplicates(data: AppData, month: string): DupGroup[] {
  const groups = new Map<string, DupGroup>();
  const push = (
    kind: 'income' | 'expense',
    scope: Scope,
    amount: number,
    id: string,
    name: string,
  ) => {
    if (amount <= 0) return;
    const key = `${kind}|${scope}|${Math.round(amount)}`;
    let g = groups.get(key);
    if (!g) {
      g = { amount: Math.round(amount), kind, scope, items: [] };
      groups.set(key, g);
    }
    g.items.push({ id, name });
  };
  data.expenses
    .filter((e) => e.month === month)
    .forEach((e) => push('expense', e.scope, e.amount, e.id, e.name));
  data.income
    .filter((i) => i.month === month)
    .forEach((i) => push('income', i.scope, i.amount, i.id, i.name));
  return [...groups.values()].filter((g) => g.items.length > 1);
}

// ── §6.3 alerts: late expenses / late income ──
export interface Alerts {
  lateExpenses: Expense[];
  lateIncome: Income[];
  missingReceipts: Expense[];
}
export function findAlerts(data: AppData, month: string): Alerts {
  const exp = data.expenses.filter((e) => e.month === month);
  const inc = data.income.filter((i) => i.month === month);
  return {
    lateExpenses: exp.filter((e) => e.status === 'late'),
    lateIncome: inc.filter((i) => i.status === 'late'),
    missingReceipts: exp.filter(
      (e) => e.receipt === 'missing' && treatmentOf(e.category) === 'operating',
    ),
  };
}

// All months that have any data, newest-first.
export function availableMonths(data: AppData): string[] {
  const set = new Set<string>();
  data.expenses.forEach((e) => set.add(e.month));
  data.income.forEach((i) => set.add(i.month));
  return [...set].sort().reverse();
}

// Latest snapshot per bank account.
export function latestBalances(data: AppData) {
  const byAcc = new Map<string, (typeof data.banks)[number]>();
  for (const b of [...data.banks].sort((a, b) => a.date.localeCompare(b.date))) {
    byAcc.set(b.account, b);
  }
  return byAcc;
}
