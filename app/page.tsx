'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AppData, Scope, Expense, Income, BankSnapshot } from '@/lib/types';
import { loadData, saveData, resetData, loadRealData, exportBackup, importBackup } from '@/lib/store';
import {
  computeMonth,
  availableMonths,
  latestBalances,
  findDuplicates,
  findAlerts,
} from '@/lib/finance';
import { monthLabel, shiftMonth, shekel, pct, toMonth, monthShort } from '@/lib/format';
import { BANK_LABEL } from '@/lib/categories';
import { Money, Row, Card, Pill } from '@/components/ui';
import Donut from '@/components/Donut';
import TxList from '@/components/TxList';
import AddSheet from '@/components/AddSheet';
import BankSheet from '@/components/BankSheet';
import {
  Plus,
  Share,
  Download,
  Refresh,
  Alert,
  Chevron,
  Diamond,
  Bank,
  Calendar,
} from '@/components/Icons';
import { buildMonthShareText, buildAppShareText, shareText } from '@/lib/share';
import { downloadCsv } from '@/lib/export';
import CloudGate from '@/components/CloudGate';
import AssetsView from '@/components/AssetsView';
import { withAssets } from '@/lib/assets';
import {
  getCode,
  setCode as cloudSetCode,
  clearCode,
  isCloudSkipped,
  skipCloud,
  cloudPull,
  cloudPush,
  cloudPushDebounced,
} from '@/lib/cloud';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
type SyncState = 'syncing' | 'synced' | 'offline' | 'local';

export default function Page() {
  const [data, setData] = useState<AppData | null>(null);
  const [month, setMonth] = useState<string>('2026-05');
  const [tab, setTab] = useState<Scope>('business');
  const [view, setView] = useState<'business' | 'home' | 'assets'>('business');
  const [addOpen, setAddOpen] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [showTx, setShowTx] = useState(false);
  const [toast, setToast] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  // cloud sync
  const [gate, setGate] = useState<'loading' | 'gate' | 'app'>('loading');
  const [code, setCodeState] = useState<string | null>(null);
  const [sync, setSync] = useState<SyncState>('local');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const codeRef = useRef<string | null>(null);
  const lastSyncRef = useRef<number>(0);

  function pickMonth(d: AppData) {
    const im = [...new Set(d.income.map((i) => i.month))].sort().reverse();
    setMonth(im[0] || availableMonths(d)[0] || toMonth(new Date()));
  }

  useEffect(() => {
    const local = loadData();
    setData(local);
    pickMonth(local);
    const c = getCode();
    if (c) {
      connect(c, local);
    } else if (isCloudSkipped()) {
      setSync('local');
      setGate('app');
    } else {
      setGate('gate');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Connect a code: adopt the cloud book if it exists, else push local up.
  async function connect(c: string, localData: AppData) {
    cloudSetCode(c);
    codeRef.current = c;
    setCodeState(c);
    setSync('syncing');
    setGate('app');
    const doc = await cloudPull(c);
    if (doc && doc.data && Array.isArray(doc.data.expenses)) {
      const injected = !Array.isArray(doc.data.assets);
      const nd = withAssets(doc.data);
      setData(nd);
      saveData(nd);
      pickMonth(nd);
      lastSyncRef.current = doc.updatedAt || Date.now();
      // If we just back-filled the portfolio into an older cloud book, push it
      // up so every device gets the assets (not only after the next edit).
      if (injected) lastSyncRef.current = await cloudPush(c, nd);
    } else {
      const t = await cloudPush(c, localData);
      lastSyncRef.current = t;
    }
    setSync('synced');
  }

  // Poll the cloud so a push from another device (or from me via REST) shows up.
  useEffect(() => {
    if (gate !== 'app' || !codeRef.current) return;
    let alive = true;
    async function poll() {
      const c = codeRef.current;
      if (!c) return;
      const doc = await cloudPull(c);
      if (alive && doc && doc.updatedAt && doc.updatedAt > lastSyncRef.current) {
        const nd = withAssets(doc.data);
        setData(nd);
        saveData(nd);
        lastSyncRef.current = doc.updatedAt;
        setSync('synced');
        notify('עודכן מהענן ☁️');
      }
    }
    const id = window.setInterval(poll, 20000);
    const onFocus = () => poll();
    window.addEventListener('focus', onFocus);
    return () => {
      alive = false;
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate]);

  function update(next: AppData) {
    setData(next);
    saveData(next);
    const c = codeRef.current;
    if (c) {
      setSync('syncing');
      cloudPushDebounced(c, next).then((t) => {
        lastSyncRef.current = t;
        setSync('synced');
      });
    }
  }
  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2200);
  }

  function addExpense(e: Expense) {
    if (!data) return;
    update({ ...data, expenses: [e, ...data.expenses], isDemo: false });
    setMonth(e.month);
    notify('ההוצאה נוספה');
  }
  function addIncome(i: Income) {
    if (!data) return;
    update({ ...data, income: [i, ...data.income], isDemo: false });
    setMonth(i.month);
    notify('ההכנסה נוספה');
  }
  function addBank(b: BankSnapshot) {
    if (!data) return;
    update({ ...data, banks: [b, ...data.banks], isDemo: false });
    notify('היתרה עודכנה');
  }
  function del(kind: 'expense' | 'income', id: string) {
    if (!data) return;
    if (kind === 'expense') update({ ...data, expenses: data.expenses.filter((e) => e.id !== id) });
    else update({ ...data, income: data.income.filter((i) => i.id !== id) });
    notify('נמחק');
  }
  function doReset() {
    if (!confirm('לאפס הכל ולהתחיל מאפס? פעולה זו תמחק את כל הנתונים (וגם בענן אם מחובר).')) return;
    const d = resetData();
    update(d);
    setMonth(toMonth(new Date()));
    notify('התחלת מאפס');
  }
  function doLoadReal() {
    if (!confirm('לטעון מחדש את נתוני מאי–יוני 2026? פעולה זו תחליף את הנתונים הנוכחיים.')) return;
    const d = loadRealData();
    update(d);
    setMonth('2026-05');
    notify('הנתונים נטענו');
  }
  function doImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const d = importBackup(String(reader.result));
      if (d) {
        update(d);
        const im = [...new Set(d.income.map((x) => x.month))].sort().reverse();
        setMonth(im[0] || month);
        notify('הגיבוי שוחזר');
      } else {
        notify('קובץ לא תקין');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }
  // cloud gate / settings
  function gateConnect(c: string) {
    connect(c, data || loadData());
  }
  function gateSkip() {
    skipCloud();
    setSync('local');
    setGate('app');
  }
  function disconnectCloud() {
    if (!confirm('להתנתק מהענן? הנתונים יישארו במכשיר זה, אך לא יסתנכרנו יותר.')) return;
    clearCode();
    codeRef.current = null;
    setCodeState(null);
    setSync('local');
    setSettingsOpen(false);
    notify('נותקת מהענן');
  }
  function changeCode() {
    setSettingsOpen(false);
    setGate('gate');
  }

  const report = useMemo(() => (data ? computeMonth(data, month) : null), [data, month]);
  const months = useMemo(() => (data ? availableMonths(data) : []), [data]);
  const balances = useMemo(() => (data ? latestBalances(data) : new Map()), [data]);
  const dups = useMemo(() => (data ? findDuplicates(data, month) : []), [data, month]);
  const alerts = useMemo(
    () => (data ? findAlerts(data, month) : { lateExpenses: [], lateIncome: [], missingReceipts: [] }),
    [data, month],
  );

  if (gate === 'gate') {
    return <CloudGate onConnect={gateConnect} onSkip={gateSkip} busy={sync === 'syncing'} />;
  }

  if (gate === 'loading' || !data || !report) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center">
        <div className="animate-pulse text-bux-green/40">טוען…</div>
      </main>
    );
  }

  const r = report;
  const alertCount =
    alerts.lateExpenses.length + alerts.lateIncome.length + dups.length;

  return (
    <main className="relative z-10 mx-auto max-w-md px-4 pb-28 pt-5">
      {/* header */}
      <header className="mb-4 flex items-center justify-between">
        <img
          src={`${basePath}/brand/logo-horizontal.png`}
          alt="CrossFit BUX"
          className="h-9 w-auto"
        />
        <div className="flex items-center gap-2 no-print">
          <button
            onClick={() => setSettingsOpen(true)}
            className="press flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[11px] font-bold shadow-card"
            aria-label="סנכרון"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                sync === 'synced'
                  ? 'bg-pos'
                  : sync === 'syncing'
                  ? 'animate-pulse bg-bux-yellow-dark'
                  : 'bg-bux-green-dark/30'
              }`}
            />
            <span className="text-bux-green-dark/70">
              {code ? (sync === 'syncing' ? 'מסנכרן…' : 'ענן') : 'מקומי'}
            </span>
          </button>
          <button
            onClick={() => shareApp()}
            className="press rounded-full bg-white p-2.5 text-bux-green shadow-card"
            aria-label="שתף"
          >
            <Share width={18} height={18} />
          </button>
        </div>
      </header>

      <div className="mb-3 text-center">
        <p className="display text-[11px] font-bold uppercase tracking-[0.2em] text-bux-green/50">
          ניהול פיננסי
        </p>
        <h1 className="text-xl font-extrabold text-bux-green-dark">תמונה פיננסית</h1>
      </div>

      {data.isDemo && (
        <div className="mb-3 flex items-center gap-2 rounded-2xl bg-bux-yellow/25 px-3 py-2 text-[12px] text-bux-green-dark no-print">
          <Calendar width={16} height={16} />
          <span className="flex-1">אלה נתוני הדגמה. הוסיפו תנועה ראשונה או</span>
          <button onClick={doReset} className="font-bold underline">
            התחילו מאפס
          </button>
        </div>
      )}

      {/* view selector: business / home / assets */}
      <div className="mb-4 grid grid-cols-3 gap-2 no-print">
        <button
          onClick={() => { setView('business'); setTab('business'); }}
          className={`press rounded-2xl py-3 text-center text-[14px] font-extrabold ${
            view === 'business' ? 'bg-bux-green text-white shadow-btn-green' : 'bg-white text-bux-green-dark hairline'
          }`}
        >
          🏢 עסק
        </button>
        <button
          onClick={() => { setView('home'); setTab('home'); }}
          className={`press rounded-2xl py-3 text-center text-[14px] font-extrabold ${
            view === 'home' ? 'bg-bux-green text-white shadow-btn-green' : 'bg-white text-bux-green-dark hairline'
          }`}
        >
          🏠 בית
        </button>
        <button
          onClick={() => setView('assets')}
          className={`press rounded-2xl py-3 text-center text-[14px] font-extrabold ${
            view === 'assets' ? 'bg-bux-green text-white shadow-btn-green' : 'bg-white text-bux-green-dark hairline'
          }`}
        >
          💎 נכסים
        </button>
      </div>

      {view === 'assets' ? (
        <AssetsView assets={data.assets || []} />
      ) : (
       <>
      {/* month picker */}
      <div className="mb-3 flex items-center justify-between rounded-2xl bg-white p-2 shadow-card hairline">
        <button
          onClick={() => setMonth(shiftMonth(month, 1))}
          className="press rounded-xl p-2 text-bux-green"
          aria-label="חודש הבא"
        >
          <Chevron width={20} height={20} className="rotate-180" />
        </button>
        <div className="text-center">
          <div className="text-[15px] font-extrabold text-bux-green-dark">{monthLabel(month)}</div>
          <div className="text-[10px] text-bux-green-dark/45">
            {r.counts.income + r.counts.expense} תנועות
          </div>
        </div>
        <button
          onClick={() => setMonth(shiftMonth(month, -1))}
          className="press rounded-xl p-2 text-bux-green"
          aria-label="חודש קודם"
        >
          <Chevron width={20} height={20} />
        </button>
      </div>

      {months.length > 1 && (
        <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto pb-1 no-print">
          {months.map((m) => (
            <button
              key={m}
              onClick={() => setMonth(m)}
              className={`press shrink-0 rounded-full px-3 py-1.5 text-[12px] font-bold ${
                m === month ? 'bg-bux-green text-white' : 'bg-white text-bux-green-dark/70 hairline'
              }`}
            >
              {monthShort(m)} {m.slice(2, 4)}׳
            </button>
          ))}
        </div>
      )}

      {/* alerts */}
      {alertCount > 0 && (
        <Card
          className="mb-4 !bg-neg/5"
          title={`התראות (${alertCount})`}
          icon={<Alert width={18} height={18} className="text-neg" />}
        >
          <ul className="space-y-1.5 text-[13px] text-bux-green-dark/80">
            {alerts.lateExpenses.map((e) => (
              <li key={e.id} className="flex justify-between gap-2">
                <span>🔴 הוצאה באיחור: {e.name}</span>
                <span className="display nums font-semibold">{shekel(e.amount)}</span>
              </li>
            ))}
            {alerts.lateIncome.map((i) => (
              <li key={i.id} className="flex justify-between gap-2">
                <span>🟠 תקבול באיחור: {i.name}</span>
                <span className="display nums font-semibold">{shekel(i.amount)}</span>
              </li>
            ))}
            {dups.map((g, idx) => (
              <li key={idx} className="text-bux-green-dark/70">
                ⚠️ כפילות אפשרית: {g.items.length} תנועות של {shekel(g.amount)} (
                {g.items.map((x) => x.name).join(', ')}) — כדאי לבדוק.
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === 'business' ? <Business r={r} balances={balances} /> : <Home r={r} balances={balances} />}

      {/* bank balances (shared) */}
      <Card
        className="mt-4"
        title="יתרות בנק"
        icon={<Bank width={18} height={18} />}
        right={
          <button
            onClick={() => setBankOpen(true)}
            className="press rounded-full bg-bux-green/8 px-3 py-1 text-[12px] font-bold text-bux-green no-print"
          >
            עדכן
          </button>
        }
      >
        {data.banks.length === 0 ? (
          <p className="py-2 text-center text-[13px] text-bux-green-dark/45">
            עדכנו יתרות בנק (מומלץ ב-20 לכל חודש).
          </p>
        ) : (
          (['business', 'personal', 'personal2'] as const).map((acc) => {
            const b = balances.get(acc);
            if (!b) return null;
            return (
              <Row
                key={acc}
                label={BANK_LABEL[acc]}
                sub={`עודכן ${b.date}`}
                value={<Money value={b.balance} strong />}
              />
            );
          })
        )}
      </Card>

      {/* transactions */}
      <Card className="mt-4" title={`תנועות — ${tab === 'business' ? 'עסק' : 'בית'}`} >
        {showTx ? (
          <>
            <TxList expenses={data.expenses.filter((e)=>e.month===month)} income={data.income.filter((i)=>i.month===month)} scope={tab} onDelete={del} />
            <button onClick={() => setShowTx(false)} className="press mt-3 w-full rounded-xl bg-bux-green/8 py-2 text-[13px] font-bold text-bux-green no-print">
              הסתר תנועות
            </button>
          </>
        ) : (
          <button onClick={() => setShowTx(true)} className="press w-full rounded-xl bg-bux-green/8 py-2.5 text-[13px] font-bold text-bux-green no-print">
            הצג את כל התנועות של החודש
          </button>
        )}
      </Card>
       </>
      )}

      {/* export / share / reset */}
      <div className="mt-4 grid grid-cols-2 gap-2 no-print">
        <button
          onClick={() => { downloadCsv(data, month); notify('הדוח יורד'); }}
          className="press flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-[13px] font-bold text-bux-green-dark hairline"
        >
          <Download width={16} height={16} /> ייצוא ל-Excel
        </button>
        <button
          onClick={shareMonth}
          className="press flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-[13px] font-bold text-bux-green-dark hairline"
        >
          <Share width={16} height={16} /> שתף סיכום
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] no-print">
        <button onClick={() => { exportBackup(data); notify('גיבוי יורד'); }} className="press flex items-center gap-1.5 text-bux-green-dark/55">
          <Download width={14} height={14} /> גיבוי לקובץ
        </button>
        <button onClick={() => fileRef.current?.click()} className="press flex items-center gap-1.5 text-bux-green-dark/55">
          שחזור מגיבוי
        </button>
        <button onClick={doLoadReal} className="press flex items-center gap-1.5 text-bux-green-dark/55">
          <Refresh width={14} height={14} /> טען מאי–יוני
        </button>
        <button onClick={doReset} className="press flex items-center gap-1.5 text-bux-green-dark/40">
          אפס נתונים
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={doImport} className="hidden" />
      </div>

      <footer className="mt-6 text-center text-[11px] text-bux-green-dark/35">
        BUX כספים · {code ? 'מסונכרן בענן הפרטי שלך' : 'נשמר במכשיר שלך בלבד'} · 🦌 Let’s Go BUX
      </footer>

      {/* floating add button */}
      <button
        onClick={() => setAddOpen(true)}
        className="press fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full bg-bux-green px-6 py-3.5 text-[15px] font-extrabold text-white shadow-btn-green no-print"
      >
        <Plus width={20} height={20} /> הוסף תנועה
      </button>

      <AddSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onAddExpense={addExpense}
        onAddIncome={addIncome}
        defaultMonth={month}
        defaultScope={tab}
      />
      <BankSheet
        open={bankOpen}
        onClose={() => setBankOpen(false)}
        onAdd={addBank}
        defaultDate={`${month}-20`}
      />

      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center no-print">
          <div className="absolute inset-0 bg-bux-green-dark/45 backdrop-blur-sm" onClick={() => setSettingsOpen(false)} />
          <div className="relative z-10 w-full max-w-sm rounded-t-3xl bg-bux-cream p-5 shadow-2xl sm:rounded-3xl animate-fade-up">
            <h2 className="mb-1 text-lg font-extrabold text-bux-green-dark">סנכרון בענן</h2>
            {code ? (
              <>
                <p className="text-[13px] text-bux-green-dark/65">
                  מחובר. הקוד האישי שלך (הזן אותו באותו אופן בכל מכשיר):
                </p>
                <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3 hairline">
                  <code className="nums text-lg font-bold text-bux-green-dark">{code}</code>
                  <button
                    onClick={() => { navigator.clipboard?.writeText(code); notify('הקוד הועתק'); }}
                    className="press rounded-lg bg-bux-green/8 px-3 py-1.5 text-[12px] font-bold text-bux-green"
                  >
                    העתק
                  </button>
                </div>
                <p className="mt-2 text-[11px] leading-snug text-bux-green-dark/45">
                  כל שינוי נשמר אוטומטית בענן הפרטי שלך ומופיע בכל המכשירים עם אותו קוד.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button onClick={changeCode} className="press rounded-2xl bg-white py-3 text-[13px] font-bold text-bux-green-dark hairline">
                    החלף קוד
                  </button>
                  <button onClick={disconnectCloud} className="press rounded-2xl bg-white py-3 text-[13px] font-bold text-neg hairline">
                    התנתק מהענן
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-[13px] text-bux-green-dark/65">
                  כרגע הנתונים נשמרים רק במכשיר הזה. חבר קוד אישי כדי לסנכרן בין כל המכשירים.
                </p>
                <button
                  onClick={() => { setSettingsOpen(false); setGate('gate'); }}
                  className="press mt-4 w-full rounded-2xl bg-bux-green py-3.5 text-[15px] font-extrabold text-white shadow-btn-green"
                >
                  חבר לענן
                </button>
              </>
            )}
            <button onClick={() => setSettingsOpen(false)} className="press mt-3 w-full text-center text-[13px] text-bux-green-dark/45">
              סגור
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-bux-green-dark px-5 py-2.5 text-[13px] font-bold text-white shadow-2xl animate-pop no-print">
          {toast}
        </div>
      )}
    </main>
  );

  async function shareMonth() {
    const res = await shareText(buildMonthShareText(data!, month));
    if (res === 'copied') notify('הסיכום הועתק');
  }
  async function shareApp() {
    const res = await shareText(buildAppShareText());
    if (res === 'copied') notify('הקישור הועתק');
  }
}

// ── Business tab ──
function Business({
  r,
  balances,
}: {
  r: ReturnType<typeof computeMonth>;
  balances: Map<string, BankSnapshot>;
}) {
  const biz = balances.get('business');
  const authPressure = r.pnl.incomeNet > 0 ? (r.pnl.taxes + r.vat.paid) / r.pnl.incomeNet : 0;
  return (
    <div className="space-y-4">
      {/* hero: cashflow board */}
      <section className="board print-block overflow-hidden rounded-3xl p-5 text-white shadow-card animate-fade-up">
        <div className="mb-3 h-1 w-12 rounded-full bg-bux-yellow" />
        <p className="text-[12px] text-white/60">עו״ש העסק (יתרה נוכחית)</p>
        <p className="display text-3xl font-bold nums">
          {biz ? shekel(biz.balance) : '—'}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat label="נכנס" value={r.bizFlow.in} tone="pos" />
          <Stat label="יצא" value={r.bizFlow.out} tone="negwhite" />
          <Stat label="תזרים נטו" value={r.bizFlow.net} tone="yellow" />
        </div>
        {(r.bizFlow.expectedIn > 0 || r.bizFlow.plannedOut > 0) && (
          <p className="mt-3 text-center text-[11px] text-white/55">
            {r.bizFlow.expectedIn > 0 && `צפוי להיכנס ${shekel(r.bizFlow.expectedIn)}`}
            {r.bizFlow.expectedIn > 0 && r.bizFlow.plannedOut > 0 && ' · '}
            {r.bizFlow.plannedOut > 0 && `מתוכנן לצאת ${shekel(r.bizFlow.plannedOut)}`}
          </p>
        )}
      </section>

      {/* P&L — real profit */}
      <Card title="רווח אמיתי (P&L)">
        <Row label="הכנסה נטו (בלי מע״מ)" sub={`מתוך ברוטו ${shekel(r.pnl.incomeGross)}`} value={<Money value={r.pnl.incomeNet} />} />
        <Row label="עלויות תפעול כולל שכר (נטו)" value={<Money value={-r.pnl.operatingNet} />} />
        <Row
          strong
          divider
          label="= רווח תפעולי"
          value={
            <span className="flex items-center gap-2">
              <Pill tone="brand">{pct(r.pnl.operatingMargin)}</Pill>
              <Money value={r.pnl.operatingProfit} strong />
            </span>
          }
        />
        <Row label="(−) מסים (מ״ה + ב״ל)" value={<Money value={-r.pnl.taxes} />} muted />
        <Row label="(−) ריבית הלוואות" value={<Money value={-r.pnl.loanInterest} />} muted />
        <Row strong divider label="= רווח נקי אמיתי" value={<Money value={r.pnl.netProfit} strong />} />

        <div className="mt-3 rounded-2xl bg-bux-green/5 p-3">
          <p className="mb-1 text-[11px] font-bold text-bux-green-dark/50">
            מתחת לקו — לא מקטין רווח תפעולי:
          </p>
          <Row indent muted label="נמשך לבעלים" value={<Money value={-r.bridge.ownerDraw} />} />
          <Row indent muted label="הופרש לחיסכון" value={<Money value={-r.bridge.savings} />} />
          <Row indent muted label="החזר קרן הלוואות" value={<Money value={-r.bridge.loanPrincipal} />} />
        </div>
      </Card>

      {/* profit → cash bridge */}
      <Card title="גשר מהרווח למזומן">
        <Row label="רווח נקי אמיתי" value={<Money value={r.bridge.netProfit} />} />
        <Row label="(−) משיכת בעלים" value={<Money value={-r.bridge.ownerDraw} />} muted />
        <Row label="(−) חיסכון והשקעות" value={<Money value={-r.bridge.savings} />} muted />
        <Row label="(−) הוצאות בית" value={<Money value={-r.bridge.homeLiving} />} muted />
        <Row label="(−) החזר קרן הלוואה" value={<Money value={-r.bridge.loanPrincipal} />} muted />
        <Row label="(+) מע״מ שנגבה וטרם הועבר" value={<Money value={r.bridge.vatHeld} signed />} muted />
        <Row strong divider label="= מזומן שנשאר בפועל" value={<Money value={r.bridge.cashRemaining} strong />} />
        <div className="mt-3 rounded-2xl bg-bux-yellow/20 p-3 text-center">
          <p className="text-[12px] font-bold text-bux-green-dark/70">התעשרת החודש בכ-</p>
          <Money value={r.bridge.gotRicher} strong className="!text-2xl" />
          <p className="mt-0.5 text-[10px] text-bux-green-dark/50">
            רווח נקי פחות הוצאות הבית (בעלים/חיסכון/קרן עדיין כסף שלך)
          </p>
        </div>
      </Card>

      {/* VAT account */}
      <Card title="חשבון המע״מ מול המדינה">
        <Row label="מע״מ עסקאות (Output)" value={<Money value={r.vat.output} />} />
        <Row label="מע״מ תשומות (Input)" value={<Money value={-r.vat.input} />} />
        <Row strong divider label="= מע״מ נטו לתשלום" value={<Money value={r.vat.net} strong />} />
        <Row label="שולם החודש" value={<Money value={-r.vat.paid} />} muted />
        <Row label="נותר להעביר" value={<Money value={r.vat.stillToTransfer} />} muted />
      </Card>

      {/* outflow donut */}
      <Card title="פילוח יציאות העסק">
        <Donut slices={r.outflows} centerLabel="סה״כ יצא" centerValue={shekel(r.outflows.reduce((a, s) => a + s.amount, 0))} />
      </Card>

      {/* insight */}
      <Card title="תובנה" className="!bg-bux-green text-white">
        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="display text-4xl font-bold text-bux-yellow nums">{pct(r.pnl.operatingMargin)}</p>
            <p className="text-[11px] text-white/60">רווח תפעולי</p>
          </div>
          <p className="flex-1 text-[13px] leading-relaxed text-white/85">
            {r.pnl.operatingMargin >= 0.4
              ? 'רווחיות תפעולית מצוינת — מעל 40% מהמחזור. '
              : r.pnl.operatingMargin >= 0.25
              ? 'רווחיות תפעולית סבירה. '
              : 'הרווחיות התפעולית נמוכה — כדאי לבחון עלויות. '}
            {authPressure > 0.18 && `לחץ הרשויות (מסים+מע״מ) גבוה: ${pct(authPressure)} מההכנסה נטו.`}
          </p>
        </div>
      </Card>
    </div>
  );
}

// ── Home tab ──
function Home({
  r,
  balances,
}: {
  r: ReturnType<typeof computeMonth>;
  balances: Map<string, BankSnapshot>;
}) {
  const p1 = balances.get('personal');
  const p2 = balances.get('personal2');
  const personalTotal = (p1?.balance ?? 0) + (p2?.balance ?? 0);
  return (
    <div className="space-y-4">
      <section className="board print-block overflow-hidden rounded-3xl p-5 text-white shadow-card animate-fade-up">
        <div className="mb-3 h-1 w-12 rounded-full bg-bux-yellow" />
        <p className="text-[12px] text-white/60">עו״ש אישי (יתרה נוכחית)</p>
        <p className="display text-3xl font-bold nums">
          {p1 || p2 ? shekel(personalTotal) : '—'}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat label="נכנס לבית" value={r.homeFlow.in} tone="pos" />
          <Stat label="יצא" value={r.home.out} tone="negwhite" />
          <Stat label="נטו" value={r.home.net} tone="yellow" />
        </div>
      </section>

      <Card title="פירוט הבית">
        <Row label="נכנס לבית (משיכות בעלים)" value={<Money value={r.home.in} />} />
        <Row label="מחיה שוטפת" value={<Money value={-r.home.living} />} muted />
        <Row label="חיסכון / השקעה" value={<Money value={-r.home.savings} />} muted />
        <Row label="החזר הלוואה (קרן+ריבית)" value={<Money value={-r.home.loan} />} muted />
        <Row strong divider label="= נשאר בבית" value={<Money value={r.home.net} strong />} />
        {r.home.net < 0 ? (
          <div className="mt-3 rounded-2xl bg-neg/8 p-3 text-center text-[13px] font-bold text-neg">
            ⚠️ גירעון בבית החודש — היציאות גדולות מהמשיכות.
          </div>
        ) : (
          <div className="mt-3 rounded-2xl bg-pos/8 p-3 text-center text-[13px] font-bold text-pos">
            ✓ עודף בבית החודש.
          </div>
        )}
      </Card>

      <Card title="החיסכון הפרטי שלך" icon={<Diamond width={18} height={18} className="text-bux-green" />}>
        <div className="text-center">
          <p className="display text-3xl font-bold text-bux-green nums">{shekel(r.home.privateSavings)}</p>
          <p className="mt-1 text-[12px] text-bux-green-dark/55">
            הופרש החודש לקרן השתלמות (דרך העסק) + קופת גמל פרטית — הון שנשאר שלך.
          </p>
        </div>
      </Card>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: 'pos' | 'negwhite' | 'yellow' }) {
  const color =
    tone === 'yellow' ? 'text-bux-yellow' : tone === 'pos' ? 'text-white' : 'text-white/90';
  return (
    <div className="rounded-2xl bg-white/10 py-2">
      <p className={`display nums text-[15px] font-bold ${color}`}>{shekel(value)}</p>
      <p className="text-[10px] text-white/55">{label}</p>
    </div>
  );
}
