'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import {
  Expense,
  Income,
  Scope,
  ExpenseCategory,
  IncomeType,
  Frequency,
  PayMethod,
  ExpenseStatus,
  IncomeStatus,
  Receipt,
} from '@/lib/types';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_ORDER,
  HOME_CATEGORY_ORDER,
  INCOME_TYPES,
  FREQUENCY_LABEL,
  METHOD_LABEL,
  EXPENSE_STATUS_LABEL,
  INCOME_STATUS_LABEL,
  RECEIPT_LABEL,
} from '@/lib/categories';
import { makeExpense, makeIncome } from '@/lib/store';
import { vatFromGross, netFromGross } from '@/lib/finance';
import { shekel } from '@/lib/format';
import { Close, CatIcon } from './Icons';

type Kind = 'expense' | 'income';

export default function AddSheet({
  open,
  onClose,
  onAddExpense,
  onAddIncome,
  defaultMonth,
  defaultScope,
}: {
  open: boolean;
  onClose: () => void;
  onAddExpense: (e: Expense) => void;
  onAddIncome: (i: Income) => void;
  defaultMonth: string;
  defaultScope: Scope;
}) {
  const [kind, setKind] = useState<Kind>('expense');
  const [scope, setScope] = useState<Scope>(defaultScope);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [hasVat, setHasVat] = useState(true);
  const [vatTouched, setVatTouched] = useState(false);
  const [category, setCategory] = useState<ExpenseCategory>('suppliers');
  const [incomeType, setIncomeType] = useState<IncomeType>('subscription');
  const [frequency, setFrequency] = useState<Frequency>('monthly');
  const [method, setMethod] = useState<PayMethod>('transfer');
  const [expStatus, setExpStatus] = useState<ExpenseStatus>('paid');
  const [incStatus, setIncStatus] = useState<IncomeStatus>('received');
  const [receipt, setReceipt] = useState<Receipt>('received');
  const [payDate, setPayDate] = useState(`${defaultMonth}-01`);
  const [month, setMonth] = useState(defaultMonth);
  const [vendor, setVendor] = useState('');
  const [notes, setNotes] = useState('');
  const [ownerCash, setOwnerCash] = useState(false);

  // reset when opened
  useEffect(() => {
    if (open) {
      setScope(defaultScope);
      setMonth(defaultMonth);
      setPayDate(`${defaultMonth}-15`);
      setName('');
      setAmount('');
      setVendor('');
      setNotes('');
      setVatTouched(false);
      setOwnerCash(false);
    }
  }, [open, defaultMonth, defaultScope]);

  // When category changes, default the VAT toggle (unless user overrode it).
  useEffect(() => {
    if (!vatTouched) setHasVat(EXPENSE_CATEGORIES[category].vatDefault);
  }, [category, vatTouched]);

  if (!open) return null;

  const amt = parseFloat(amount) || 0;
  const vat = hasVat ? vatFromGross(amt) : 0;
  const net = amt - vat;
  const catMeta = EXPENSE_CATEGORIES[category];
  const catOrder = scope === 'home' ? HOME_CATEGORY_ORDER : EXPENSE_CATEGORY_ORDER;

  const canSave = name.trim().length > 0 && amt > 0;

  function save() {
    if (!canSave) return;
    if (kind === 'expense') {
      onAddExpense(
        makeExpense({
          name: name.trim(),
          amount: amt,
          hasVat,
          category,
          scope,
          frequency,
          payDate,
          month,
          vendor: vendor.trim(),
          method,
          status: expStatus,
          receipt,
          notes: notes.trim(),
        }),
      );
    } else {
      onAddIncome(
        makeIncome({
          name: name.trim(),
          amount: amt,
          type: incomeType,
          scope,
          payDate,
          month,
          status: incStatus,
          method,
          isOwnerCashDraw: ownerCash,
          notes: notes.trim(),
        }),
      );
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-bux-green-dark/45 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-bux-cream p-5 shadow-2xl sm:rounded-3xl no-scrollbar animate-fade-up">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-bux-green-dark">הוספת תנועה</h2>
          <button onClick={onClose} className="press rounded-full bg-white p-2 text-bux-green shadow-card">
            <Close width={18} height={18} />
          </button>
        </div>

        {/* income / expense toggle */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          <Toggle active={kind === 'expense'} onClick={() => setKind('expense')} tone="neg">
            הוצאה
          </Toggle>
          <Toggle active={kind === 'income'} onClick={() => setKind('income')} tone="pos">
            הכנסה
          </Toggle>
        </div>

        {/* scope */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          <Toggle active={scope === 'business'} onClick={() => setScope('business')}>
            🏢 עסק
          </Toggle>
          <Toggle active={scope === 'home'} onClick={() => setScope('home')}>
            🏠 בית
          </Toggle>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="lbl">שם</label>
            <input
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === 'expense' ? 'למשל: שכירות המקום' : 'למשל: מנויים חודשיים'}
              autoFocus
            />
          </div>

          <div>
            <label className="lbl">סכום (₪ ברוטו, כולל מע״מ)</label>
            <input
              className="field nums"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
              inputMode="decimal"
              placeholder="0"
            />
          </div>

          {/* category (expense) or type (income) */}
          {kind === 'expense' ? (
            <div>
              <label className="lbl">קטגוריה</label>
              <div className="relative">
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-bux-green">
                  <CatIcon name={catMeta.icon} width={20} height={20} />
                </span>
                <select
                  className="field pr-10"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                >
                  {catOrder.map((c) => (
                    <option key={c} value={c}>
                      {EXPENSE_CATEGORIES[c].label}
                    </option>
                  ))}
                </select>
              </div>
              {catMeta.hint && (
                <p className="mt-1 text-[11px] leading-snug text-bux-green-dark/50">{catMeta.hint}</p>
              )}
            </div>
          ) : (
            <div>
              <label className="lbl">סוג הכנסה</label>
              <select
                className="field"
                value={incomeType}
                onChange={(e) => setIncomeType(e.target.value as IncomeType)}
              >
                {Object.entries(INCOME_TYPES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* VAT toggle + live calc (expense only) */}
          {kind === 'expense' && (
            <button
              type="button"
              onClick={() => {
                setVatTouched(true);
                setHasVat((v) => !v);
              }}
              className={`press flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-right ${
                hasVat ? 'border-bux-green bg-bux-green/5' : 'border-bux-green/15 bg-white'
              }`}
            >
              <span className="text-[14px] font-bold text-bux-green-dark">כולל מע״מ (18%)</span>
              <span className="flex items-center gap-2">
                {hasVat && amt > 0 && (
                  <span className="text-[11px] text-bux-green-dark/55 nums">
                    מע״מ {shekel(vat)} · נטו {shekel(net)}
                  </span>
                )}
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                    hasVat ? 'border-bux-green bg-bux-green text-white' : 'border-bux-green/30'
                  }`}
                >
                  {hasVat ? '✓' : ''}
                </span>
              </span>
            </button>
          )}

          {/* owner cash draw (income only) */}
          {kind === 'income' && (
            <button
              type="button"
              onClick={() => setOwnerCash((v) => !v)}
              className={`press flex w-full items-center justify-between rounded-2xl border-2 px-4 py-3 text-right ${
                ownerCash ? 'border-bux-green bg-bux-green/5' : 'border-bux-green/15 bg-white'
              }`}
            >
              <span className="min-w-0">
                <span className="block text-[14px] font-bold text-bux-green-dark">
                  מזומן שנמשך ישירות לבעלים
                </span>
                <span className="block text-[11px] text-bux-green-dark/50">
                  ייספר כהכנסת עסק + משיכת בעלים מקבילה (שקיפות)
                </span>
              </span>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                  ownerCash ? 'border-bux-green bg-bux-green text-white' : 'border-bux-green/30'
                }`}
              >
                {ownerCash ? '✓' : ''}
              </span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="lbl">תאריך תשלום</label>
              <input
                type="date"
                className="field nums"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
              />
            </div>
            <div>
              <label className="lbl">חודש פעילות</label>
              <input
                type="month"
                className="field nums"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </div>
          </div>
          <p className="-mt-1.5 text-[11px] leading-snug text-bux-green-dark/50">
            חודש פעילות = החודש שאליו התנועה שייכת כלכלית, גם אם הכסף נכנס/יצא בחודש אחר.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="lbl">אמצעי תשלום</label>
              <select className="field" value={method} onChange={(e) => setMethod(e.target.value as PayMethod)}>
                {Object.entries(METHOD_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="lbl">סטטוס</label>
              {kind === 'expense' ? (
                <select className="field" value={expStatus} onChange={(e) => setExpStatus(e.target.value as ExpenseStatus)}>
                  {Object.entries(EXPENSE_STATUS_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              ) : (
                <select className="field" value={incStatus} onChange={(e) => setIncStatus(e.target.value as IncomeStatus)}>
                  {Object.entries(INCOME_STATUS_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {kind === 'expense' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="lbl">תדירות</label>
                <select className="field" value={frequency} onChange={(e) => setFrequency(e.target.value as Frequency)}>
                  {Object.entries(FREQUENCY_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="lbl">קבלה / חשבונית</label>
                <select className="field" value={receipt} onChange={(e) => setReceipt(e.target.value as Receipt)}>
                  {Object.entries(RECEIPT_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label className="lbl">{kind === 'expense' ? 'ספק / למי משלמים' : 'הערות'}</label>
            {kind === 'expense' ? (
              <input className="field" value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="לא חובה" />
            ) : (
              <input className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="לא חובה" />
            )}
          </div>
          {kind === 'expense' && (
            <div>
              <label className="lbl">הערות</label>
              <input className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="לא חובה" />
            </div>
          )}
        </div>

        <button
          onClick={save}
          disabled={!canSave}
          className={`press mt-5 w-full rounded-2xl py-4 text-center text-[16px] font-extrabold text-white shadow-btn-green ${
            canSave ? 'bg-bux-green' : 'cursor-not-allowed bg-bux-green/40 shadow-none'
          }`}
        >
          {kind === 'expense' ? 'הוסף הוצאה' : 'הוסף הכנסה'}
          {amt > 0 ? ` · ${shekel(amt)}` : ''}
        </button>
      </div>
    </div>
  );
}

function Toggle({
  active,
  onClick,
  children,
  tone = 'brand',
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  tone?: 'brand' | 'pos' | 'neg';
}) {
  const activeCls =
    tone === 'pos'
      ? 'border-pos bg-pos text-white'
      : tone === 'neg'
      ? 'border-neg bg-neg text-white'
      : 'border-bux-green bg-bux-green text-white';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`press rounded-2xl border-2 py-3 text-center text-[15px] font-bold ${
        active ? activeCls : 'border-bux-green/15 bg-white text-bux-green-dark'
      }`}
    >
      {children}
    </button>
  );
}
