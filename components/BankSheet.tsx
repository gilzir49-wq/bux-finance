'use client';

import { useState } from 'react';
import { BankAccount, BankSnapshot } from '@/lib/types';
import { BANK_LABEL } from '@/lib/categories';
import { makeBank } from '@/lib/store';
import { Close } from './Icons';

// Quick "update bank balance" snapshot editor.
export default function BankSheet({
  open,
  onClose,
  onAdd,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (b: BankSnapshot) => void;
  defaultDate: string;
}) {
  const [account, setAccount] = useState<BankAccount>('business');
  const [balance, setBalance] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [notes, setNotes] = useState('');

  if (!open) return null;
  const bal = parseFloat(balance);
  const valid = !Number.isNaN(bal) && date;

  function save() {
    if (!valid) return;
    onAdd(makeBank({ account, balance: bal, date, notes: notes.trim() }));
    setBalance('');
    setNotes('');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-bux-green-dark/45 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-sm rounded-t-3xl bg-bux-cream p-5 shadow-2xl sm:rounded-3xl animate-fade-up">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-bux-green-dark">עדכון יתרת בנק</h2>
          <button onClick={onClose} className="press rounded-full bg-white p-2 text-bux-green shadow-card">
            <Close width={18} height={18} />
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="lbl">חשבון</label>
            <select className="field" value={account} onChange={(e) => setAccount(e.target.value as BankAccount)}>
              {Object.entries(BANK_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="lbl">יתרה (₪ — אפשר מינוס)</label>
            <input
              className="field nums"
              value={balance}
              onChange={(e) => setBalance(e.target.value.replace(/[^\d.-]/g, ''))}
              inputMode="decimal"
              placeholder="0"
            />
          </div>
          <div>
            <label className="lbl">תאריך עדכון</label>
            <input type="date" className="field nums" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className="lbl">הערות</label>
            <input className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="לא חובה" />
          </div>
        </div>

        <button
          onClick={save}
          disabled={!valid}
          className={`press mt-5 w-full rounded-2xl py-4 text-[16px] font-extrabold text-white shadow-btn-green ${
            valid ? 'bg-bux-green' : 'cursor-not-allowed bg-bux-green/40 shadow-none'
          }`}
        >
          שמור יתרה
        </button>
      </div>
    </div>
  );
}
