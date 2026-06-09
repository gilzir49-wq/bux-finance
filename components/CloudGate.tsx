'use client';

import { useState } from 'react';
import { normalizeCode } from '@/lib/cloud';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

// First-run screen: enter a personal sync code (same code on every device).
export default function CloudGate({
  onConnect,
  onSkip,
  busy,
}: {
  onConnect: (code: string) => void;
  onSkip: () => void;
  busy?: boolean;
}) {
  const [code, setCode] = useState('');
  const clean = normalizeCode(code);
  const ok = clean.length >= 4;

  return (
    <main className="relative z-10 mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center px-6 py-10">
      <img src={`${basePath}/brand/logo-icon.png`} alt="BUX" className="mb-5 h-20 w-20 rounded-2xl shadow-card" />
      <h1 className="text-center text-2xl font-extrabold text-bux-green-dark">סנכרון בענן</h1>
      <p className="mt-2 text-center text-[14px] leading-relaxed text-bux-green-dark/65">
        בחר <b>קוד אישי</b> (כמו סיסמה). הזן את אותו הקוד בכל מכשיר — טלפון ומחשב —
        וכל הנתונים יסתנכרנו אוטומטית ביניהם.
      </p>

      <div className="mt-6 w-full">
        <label className="lbl">הקוד האישי שלך</label>
        <input
          className="field text-center text-lg nums"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="למשל: bux2026"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && ok && !busy) onConnect(clean);
          }}
        />
        <p className="mt-1.5 text-[11px] leading-snug text-bux-green-dark/45">
          לפחות 4 תווים. רק מי שיודע את הקוד המדויק יכול לראות את הנתונים — אף אחד לא
          יכול "לרשום" את כל הקודים. שמור אותו במקום בטוח.
        </p>
      </div>

      <button
        onClick={() => ok && !busy && onConnect(clean)}
        disabled={!ok || busy}
        className={`press mt-5 w-full rounded-2xl py-4 text-[16px] font-extrabold text-white shadow-btn-green ${
          ok && !busy ? 'bg-bux-green' : 'cursor-not-allowed bg-bux-green/40 shadow-none'
        }`}
      >
        {busy ? 'מתחבר…' : 'התחבר וסנכרן'}
      </button>

      <button onClick={onSkip} className="press mt-4 text-[13px] text-bux-green-dark/45">
        המשך בלי ענן (נשמר רק במכשיר הזה)
      </button>
    </main>
  );
}
