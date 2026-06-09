// Monthly report export — a UTF-8 CSV (opens in Excel) for the accountant,
// plus a plain-text summary used for sharing. All client-side, no deps.

import { AppData } from './types';
import { computeMonth } from './finance';
import {
  EXPENSE_CATEGORIES,
  INCOME_TYPES,
  SCOPE_LABEL,
  EXPENSE_STATUS_LABEL,
  INCOME_STATUS_LABEL,
} from './categories';
import { monthLabel, shekel } from './format';

function csvCell(v: string | number): string {
  const s = String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

// Detailed line-by-line CSV of every transaction in the month.
export function monthCsv(data: AppData, month: string): string {
  const rows: (string | number)[][] = [];
  rows.push([
    'סוג',
    'שם',
    'קטגוריה / סוג',
    'עסק/בית',
    'סכום ברוטו',
    'מע״מ',
    'נטו',
    'תאריך',
    'אמצעי',
    'סטטוס',
    'ספק/מקור',
    'הערות',
  ]);
  data.income
    .filter((i) => i.month === month)
    .forEach((i) =>
      rows.push([
        'הכנסה',
        i.name,
        INCOME_TYPES[i.type].label,
        SCOPE_LABEL[i.scope],
        Math.round(i.amount),
        '',
        '',
        i.payDate,
        '',
        INCOME_STATUS_LABEL[i.status],
        '',
        i.notes,
      ]),
    );
  data.expenses
    .filter((e) => e.month === month)
    .forEach((e) =>
      rows.push([
        'הוצאה',
        e.name,
        EXPENSE_CATEGORIES[e.category].label,
        SCOPE_LABEL[e.scope],
        Math.round(e.amount),
        Math.round(e.vatInput),
        Math.round(e.amount - e.vatInput),
        e.payDate,
        '',
        EXPENSE_STATUS_LABEL[e.status],
        e.vendor,
        e.notes,
      ]),
    );

  // summary block
  const r = computeMonth(data, month);
  rows.push([]);
  rows.push(['— סיכום ' + monthLabel(month) + ' —']);
  rows.push(['הכנסה נטו', Math.round(r.pnl.incomeNet)]);
  rows.push(['עלויות תפעול (נטו)', Math.round(r.pnl.operatingNet)]);
  rows.push(['רווח תפעולי', Math.round(r.pnl.operatingProfit)]);
  rows.push(['מסים', Math.round(r.pnl.taxes)]);
  rows.push(['ריבית הלוואות', Math.round(r.pnl.loanInterest)]);
  rows.push(['רווח נקי אמיתי', Math.round(r.pnl.netProfit)]);
  rows.push(['מע״מ עסקאות', Math.round(r.vat.output)]);
  rows.push(['מע״מ תשומות', Math.round(r.vat.input)]);
  rows.push(['מע״מ נטו לתשלום', Math.round(r.vat.net)]);
  rows.push(['מזומן שנשאר בפועל', Math.round(r.bridge.cashRemaining)]);

  const body = rows.map((row) => row.map(csvCell).join(',')).join('\n');
  return '﻿' + body; // BOM so Excel reads Hebrew/UTF-8 correctly
}

export function downloadCsv(data: AppData, month: string) {
  if (typeof window === 'undefined') return;
  const csv = monthCsv(data, month);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BUX-כספים-${month}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
