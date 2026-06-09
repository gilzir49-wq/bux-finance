'use client';

import { Expense, Income, Scope } from '@/lib/types';
import {
  EXPENSE_CATEGORIES,
  INCOME_TYPES,
  EXPENSE_STATUS_LABEL,
  INCOME_STATUS_LABEL,
} from '@/lib/categories';
import { shekel, shortDate } from '@/lib/format';
import { CatIcon, Trash } from './Icons';

export default function TxList({
  expenses,
  income,
  scope,
  onDelete,
}: {
  expenses: Expense[];
  income: Income[];
  scope: Scope;
  onDelete: (kind: 'expense' | 'income', id: string) => void;
}) {
  const exp = expenses.filter((e) => e.scope === scope).sort((a, b) => b.amount - a.amount);
  const inc = income.filter((i) => i.scope === scope).sort((a, b) => b.amount - a.amount);

  if (exp.length === 0 && inc.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-bux-green-dark/45">
        אין תנועות החודש הזה. לחצו על + כדי להוסיף.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {inc.length > 0 && (
        <div>
          <h3 className="mb-1.5 text-[12px] font-bold text-pos">הכנסות ({inc.length})</h3>
          <ul className="space-y-1.5">
            {inc.map((i) => (
              <li
                key={i.id}
                className="group flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5 hairline"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pos/10 text-pos">
                  <CatIcon name={INCOME_TYPES[i.type].icon} width={18} height={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-bux-green-dark">{i.name}</p>
                  <p className="text-[11px] text-bux-green-dark/45">
                    {shortDate(i.payDate)} · {INCOME_STATUS_LABEL[i.status]}
                    {i.isOwnerCashDraw ? ' · מזומן לבעלים' : ''}
                  </p>
                </div>
                <span className="display nums shrink-0 font-bold text-pos">{shekel(i.amount)}</span>
                <button
                  onClick={() => onDelete('income', i.id)}
                  className="press shrink-0 rounded-lg p-1.5 text-bux-green-dark/25 hover:text-neg"
                  aria-label="מחק"
                >
                  <Trash width={16} height={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {exp.length > 0 && (
        <div>
          <h3 className="mb-1.5 text-[12px] font-bold text-neg">הוצאות ({exp.length})</h3>
          <ul className="space-y-1.5">
            {exp.map((e) => {
              const meta = EXPENSE_CATEGORIES[e.category];
              const late = e.status === 'late';
              return (
                <li
                  key={e.id}
                  className={`group flex items-center gap-3 rounded-2xl px-3 py-2.5 hairline ${
                    late ? 'bg-neg/5' : 'bg-white'
                  }`}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-bux-green/8 text-bux-green">
                    <CatIcon name={meta.icon} width={18} height={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-bux-green-dark">{e.name}</p>
                    <p className="text-[11px] text-bux-green-dark/45">
                      {meta.label} · {shortDate(e.payDate)}
                      {late ? ' · ' : ''}
                      {late && <span className="font-bold text-neg">באיחור</span>}
                      {e.hasVat ? ` · מע״מ ${shekel(e.vatInput)}` : ''}
                    </p>
                  </div>
                  <span className="display nums shrink-0 font-bold text-bux-green-dark">
                    {shekel(e.amount)}
                  </span>
                  <button
                    onClick={() => onDelete('expense', e.id)}
                    className="press shrink-0 rounded-lg p-1.5 text-bux-green-dark/25 hover:text-neg"
                    aria-label="מחק"
                  >
                    <Trash width={16} height={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
