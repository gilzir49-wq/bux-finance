'use client';

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Expense, Income, Scope, Receipt } from '@/lib/types';
import {
  EXPENSE_CATEGORIES,
  INCOME_TYPES,
  EXPENSE_STATUS_LABEL,
  INCOME_STATUS_LABEL,
  RECEIPT_LABEL,
  FREQUENCY_LABEL,
  METHOD_LABEL,
} from '@/lib/categories';
import { shekel, shortDate } from '@/lib/format';
import { CatIcon, Trash, Chevron } from './Icons';

type GroupBy = 'none' | 'category' | 'vendor' | 'receipt' | 'status';
type Quick = 'all' | 'missing' | 'has' | 'late';

const GROUP_OPTS: { key: GroupBy; label: string }[] = [
  { key: 'none', label: 'ללא' },
  { key: 'category', label: 'קטגוריה' },
  { key: 'vendor', label: 'ספק' },
  { key: 'receipt', label: 'קבלה' },
  { key: 'status', label: 'סטטוס' },
];

// Small colored badge for receipt status.
function ReceiptBadge({ r }: { r: Receipt }) {
  if (r === 'received')
    return <span className="rounded-full bg-pos/12 px-2 py-0.5 text-[10px] font-bold text-pos">✓ קבלה</span>;
  if (r === 'missing')
    return <span className="rounded-full bg-neg/12 px-2 py-0.5 text-[10px] font-bold text-neg">✗ חסרה</span>;
  return <span className="text-[10px] text-bux-green-dark/30">—</span>;
}

function StatusBadge({ s }: { s: Expense['status'] }) {
  if (s === 'late')
    return <span className="rounded-full bg-neg/12 px-2 py-0.5 text-[10px] font-bold text-neg">באיחור</span>;
  if (s === 'planned')
    return <span className="rounded-full bg-bux-yellow/30 px-2 py-0.5 text-[10px] font-bold text-bux-green-dark">מתוכנן</span>;
  return null;
}

export default function Ledger({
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
  const [groupBy, setGroupBy] = useState<GroupBy>('none');
  const [quick, setQuick] = useState<Quick>('all');
  const [open, setOpen] = useState<Expense | Income | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const exp = useMemo(() => {
    let list = expenses.filter((e) => e.scope === scope);
    if (quick === 'missing') list = list.filter((e) => e.receipt === 'missing');
    else if (quick === 'has') list = list.filter((e) => e.receipt === 'received');
    else if (quick === 'late') list = list.filter((e) => e.status === 'late');
    return list.sort((a, b) => b.amount - a.amount);
  }, [expenses, scope, quick]);

  const inc = useMemo(
    () => income.filter((i) => i.scope === scope).sort((a, b) => b.amount - a.amount),
    [income, scope],
  );

  function expGroupKey(e: Expense): string {
    switch (groupBy) {
      case 'category': return EXPENSE_CATEGORIES[e.category].label;
      case 'vendor': return e.vendor?.trim() || 'ללא ספק';
      case 'receipt': return RECEIPT_LABEL[e.receipt];
      case 'status': return EXPENSE_STATUS_LABEL[e.status];
      default: return '';
    }
  }

  // Build ordered groups (by total desc) for expenses.
  const expGroups = useMemo(() => {
    if (groupBy === 'none') return [{ key: '', items: exp }];
    const map = new Map<string, Expense[]>();
    for (const e of exp) {
      const k = expGroupKey(e);
      (map.get(k) || map.set(k, []).get(k)!).push(e);
    }
    return [...map.entries()]
      .map(([key, items]) => ({ key, items }))
      .sort((a, b) => b.items.reduce((s, e) => s + e.amount, 0) - a.items.reduce((s, e) => s + e.amount, 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exp, groupBy]);

  const incTotal = inc.reduce((s, i) => s + i.amount, 0);

  return (
    <div className="space-y-3">
      {/* group-by selector */}
      <div className="no-print">
        <div className="mb-1.5 text-[11px] font-bold text-bux-green-dark/50">קבץ לפי:</div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {GROUP_OPTS.map((g) => (
            <button
              key={g.key}
              onClick={() => setGroupBy(g.key)}
              className={`press shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold ${
                groupBy === g.key ? 'bg-bux-green text-white' : 'bg-white text-bux-green-dark/70 hairline'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* quick filters */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 no-print">
        {([
          ['all', 'הכל'],
          ['missing', '✗ חסרות קבלה'],
          ['has', '✓ יש קבלה'],
          ['late', 'באיחור'],
        ] as [Quick, string][]).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setQuick(k)}
            className={`press shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold ${
              quick === k ? 'bg-bux-green-dark text-white' : 'bg-bux-green/8 text-bux-green-dark/70'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* income (only when no quick filter narrows to expenses) */}
      {quick === 'all' && inc.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <h3 className="text-[12px] font-bold text-pos">הכנסות ({inc.length})</h3>
            <span className="display nums text-[12px] font-bold text-pos">{shekel(incTotal)}</span>
          </div>
          <ul className="space-y-1.5">
            {inc.map((i) => (
              <li key={i.id}>
                <button
                  onClick={() => setOpen(i)}
                  className="press flex w-full items-center gap-3 rounded-2xl bg-white px-3 py-2.5 text-right hairline"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pos/10 text-pos">
                    <CatIcon name={INCOME_TYPES[i.type].icon} width={18} height={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-semibold text-bux-green-dark">{i.name}</p>
                    <p className="text-[11px] text-bux-green-dark/45">
                      {shortDate(i.payDate)} · {INCOME_STATUS_LABEL[i.status]}
                    </p>
                  </div>
                  <span className="display nums shrink-0 font-bold text-pos">{shekel(i.amount)}</span>
                  <Chevron width={16} height={16} className="shrink-0 text-bux-green-dark/25" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* expenses */}
      {exp.length === 0 ? (
        <p className="py-6 text-center text-sm text-bux-green-dark/45">אין הוצאות שתואמות לסינון.</p>
      ) : (
        <div className="space-y-3">
          {expGroups.map((grp) => {
            const sum = grp.items.reduce((s, e) => s + e.amount, 0);
            const isCol = collapsed[grp.key];
            return (
              <div key={grp.key || 'flat'}>
                {groupBy !== 'none' && (
                  <button
                    onClick={() => setCollapsed((c) => ({ ...c, [grp.key]: !c[grp.key] }))}
                    className="press mb-1.5 flex w-full items-center justify-between rounded-xl bg-bux-green/6 px-3 py-1.5"
                  >
                    <span className="flex items-center gap-1.5 text-[12px] font-bold text-bux-green-dark">
                      <Chevron width={14} height={14} className={isCol ? '-rotate-90' : ''} />
                      {grp.key} ({grp.items.length})
                    </span>
                    <span className="display nums text-[12px] font-bold text-bux-green-dark">{shekel(sum)}</span>
                  </button>
                )}
                {!isCol && (
                  <ul className="space-y-1.5">
                    {grp.items.map((e) => {
                      const meta = EXPENSE_CATEGORIES[e.category];
                      return (
                        <li key={e.id}>
                          <button
                            onClick={() => setOpen(e)}
                            className={`press flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-right hairline ${
                              e.status === 'late' ? 'bg-neg/5' : 'bg-white'
                            }`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-bux-green/8 text-bux-green">
                              <CatIcon name={meta.icon} width={18} height={18} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[14px] font-semibold text-bux-green-dark">{e.name}</p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] text-bux-green-dark/45">
                                  {meta.label} · {shortDate(e.payDate)}
                                </span>
                                <StatusBadge s={e.status} />
                                <ReceiptBadge r={e.receipt} />
                              </div>
                            </div>
                            <span className="display nums shrink-0 font-bold text-bux-green-dark">{shekel(e.amount)}</span>
                            <Chevron width={16} height={16} className="shrink-0 text-bux-green-dark/25" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* detail sheet — portaled to body so `fixed` escapes the card's transform */}
      {open && mounted && createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center no-print">
          <div className="absolute inset-0 bg-bux-green-dark/45 backdrop-blur-sm" onClick={() => setOpen(null)} />
          <div className="relative z-10 max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-bux-cream p-5 shadow-2xl sm:rounded-3xl animate-fade-up">
            <div className="mb-3 flex items-start justify-between gap-3">
              <h2 className="text-lg font-extrabold text-bux-green-dark">{open.name}</h2>
              <span className={`display nums shrink-0 text-2xl font-bold ${open.kind === 'income' ? 'text-pos' : 'text-bux-green-dark'}`}>
                {shekel(open.amount)}
              </span>
            </div>

            <div className="space-y-2 rounded-2xl bg-white p-3 hairline">
              {open.kind === 'expense' ? (
                <>
                  <DetailRow label="קטגוריה" value={EXPENSE_CATEGORIES[open.category].label} onClick={() => { setGroupBy('category'); setOpen(null); }} />
                  <DetailRow label="עסק / בית" value={open.scope === 'business' ? 'עסק' : 'בית'} />
                  {open.vendor && <DetailRow label="ספק" value={open.vendor} onClick={() => { setGroupBy('vendor'); setOpen(null); }} />}
                  <DetailRow label="אמצעי תשלום" value={METHOD_LABEL[open.method]} />
                  <DetailRow label="תדירות" value={FREQUENCY_LABEL[open.frequency]} />
                  <DetailRow label="תאריך תשלום" value={open.payDate.split('-').reverse().join('.')} />
                  <DetailRow label="סטטוס תשלום" value={EXPENSE_STATUS_LABEL[open.status]} tone={open.status === 'late' ? 'bad' : open.status === 'paid' ? 'good' : 'warn'} />
                  <DetailRow label="קבלה / חשבונית" value={RECEIPT_LABEL[open.receipt]} tone={open.receipt === 'received' ? 'good' : open.receipt === 'missing' ? 'bad' : 'muted'} />
                  {open.hasVat && <DetailRow label="מע״מ תשומות לקיזוז" value={shekel(open.vatInput)} />}
                  {open.notes && <DetailRow label="הערות" value={open.notes} />}
                </>
              ) : (
                <>
                  <DetailRow label="סוג הכנסה" value={INCOME_TYPES[open.type].label} />
                  <DetailRow label="עסק / בית" value={open.scope === 'business' ? 'עסק' : 'בית'} />
                  <DetailRow label="אמצעי קבלה" value={METHOD_LABEL[open.method]} />
                  <DetailRow label="תאריך" value={open.payDate.split('-').reverse().join('.')} />
                  <DetailRow label="סטטוס" value={INCOME_STATUS_LABEL[open.status]} tone={open.status === 'received' ? 'good' : open.status === 'late' ? 'bad' : 'warn'} />
                  {open.isOwnerCashDraw && <DetailRow label="מזומן לבעלים" value="כן" />}
                  {open.notes && <DetailRow label="הערות" value={open.notes} />}
                </>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => { if (confirm('למחוק את התנועה?')) { onDelete(open.kind, open.id); setOpen(null); } }}
                className="press flex items-center justify-center gap-1.5 rounded-2xl bg-neg/10 px-4 py-3 text-[13px] font-bold text-neg"
              >
                <Trash width={16} height={16} /> מחק
              </button>
              <button onClick={() => setOpen(null)} className="press flex-1 rounded-2xl bg-bux-green py-3 text-[14px] font-extrabold text-white shadow-btn-green">
                סגור
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

function DetailRow({
  label,
  value,
  onClick,
  tone,
}: {
  label: string;
  value: string;
  onClick?: () => void;
  tone?: 'good' | 'bad' | 'warn' | 'muted';
}) {
  const color =
    tone === 'good' ? 'text-pos' : tone === 'bad' ? 'text-neg' : tone === 'warn' ? 'text-bux-yellow-dark' : tone === 'muted' ? 'text-bux-green-dark/40' : 'text-bux-green-dark';
  return (
    <div className="flex items-start justify-between gap-3 border-b border-bux-green/8 py-1.5 last:border-0">
      <span className="text-[12px] text-bux-green-dark/55">{label}</span>
      {onClick ? (
        <button onClick={onClick} className="press max-w-[60%] text-left text-[13px] font-bold text-bux-green underline decoration-bux-green/30 underline-offset-2">
          {value}
        </button>
      ) : (
        <span className={`max-w-[60%] text-left text-[13px] font-bold ${color}`}>{value}</span>
      )}
    </div>
  );
}
