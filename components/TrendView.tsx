'use client';

import { useState } from 'react';
import { BANK_HISTORY, trendStats } from '@/lib/bankHistory';
import { shekel } from '@/lib/format';
import { Card, Money } from './ui';
import { Alert } from './Icons';

export default function TrendView() {
  const h = BANK_HISTORY;
  const s = trendStats();
  const [showTable, setShowTable] = useState(false);

  // ── line chart geometry ──
  const W = 340, H = 190, padL = 8, padR = 8, padT = 14, padB = 26;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const allVals = [
    ...h.map((m) => m.bizEnd),
    ...h.map((m) => m.perEnd),
    s.bizForecast3,
    0,
  ];
  const maxV = Math.max(...allVals);
  const minV = Math.min(...allVals);
  const span = maxV - minV || 1;
  const x = (i: number, total: number) => padL + (innerW * i) / (total - 1);
  const y = (v: number) => padT + innerH * (1 - (v - minV) / span);

  const bizPts = h.map((m, i) => `${x(i, h.length)},${y(m.bizEnd)}`).join(' ');
  const perPts = h.map((m, i) => `${x(i, h.length)},${y(m.perEnd)}`).join(' ');
  const zeroY = y(0);
  // forecast dashed segment from last business point
  const lastX = x(h.length - 1, h.length);
  const fX = padL + innerW; // push forecast to right edge
  const fY = y(s.bizForecast3);

  return (
    <div className="space-y-4">
      {/* headline */}
      <section className="board print-block relative overflow-hidden rounded-3xl p-5 text-white shadow-card animate-fade-up">
        <div className="absolute right-4 top-4 h-1 w-12 rounded-full bg-bux-yellow" />
        <div className="text-[13px] font-bold text-bux-yellow/90">מגמת עו״ש · 10 חודשים אחורה</div>
        <p className="mt-1 text-[12px] leading-relaxed text-white/70">
          הרווח התפעולי חיובי — אבל הבנק מספר את האמת. כך נראתה היתרה בסוף כל חודש:
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white/10 px-3 py-2.5">
            <div className="text-[11px] text-white/60">עו״ש עסק — מ-0 ל:</div>
            <div className="display text-xl font-bold nums text-neg-foreground" style={{ color: '#ff8a7a' }}>{shekel(s.bizEndNow)}</div>
          </div>
          <div className="rounded-2xl bg-white/10 px-3 py-2.5">
            <div className="text-[11px] text-white/60">שריפת מזומן ממוצעת</div>
            <div className="display text-xl font-bold nums" style={{ color: '#ff8a7a' }}>{shekel(s.bizAvgNet)}<span className="text-[11px] font-normal text-white/50">/חודש</span></div>
          </div>
        </div>
      </section>

      {/* line chart */}
      <Card title="יתרת סוף חודש — עסק מול אישי">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ direction: 'ltr' }}>
          {/* zero line */}
          <line x1={padL} y1={zeroY} x2={W - padR} y2={zeroY} stroke="#1E4D2B" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="3 3" />
          <text x={padL} y={zeroY - 3} fontSize="8" fill="#1E4D2B" fillOpacity="0.4">0</text>
          {/* forecast dashed (business) */}
          <line x1={lastX} y1={y(s.bizEndNow)} x2={fX} y2={fY} stroke="#C4321F" strokeWidth="2" strokeDasharray="4 3" strokeOpacity="0.6" />
          <circle cx={fX} cy={fY} r="3" fill="#C4321F" fillOpacity="0.6" />
          {/* business line */}
          <polyline points={bizPts} fill="none" stroke="#1E4D2B" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {h.map((m, i) => (
            <circle key={m.month} cx={x(i, h.length)} cy={y(m.bizEnd)} r="2.5" fill="#1E4D2B" />
          ))}
          {/* personal line */}
          <polyline points={perPts} fill="none" stroke="#E6A100" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {h.map((m, i) => (
            <circle key={m.month} cx={x(i, h.length)} cy={y(m.perEnd)} r="2.5" fill="#E6A100" />
          ))}
          {/* x labels (every other) */}
          {h.map((m, i) => (i % 2 === 0 ? (
            <text key={m.month} x={x(i, h.length)} y={H - 8} fontSize="8" fill="#1E4D2B" fillOpacity="0.5" textAnchor="middle">{m.label}</text>
          ) : null))}
        </svg>
        <div className="mt-1 flex justify-center gap-4 text-[11px]">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-bux-green" /> עסק</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: '#E6A100' }} /> אישי</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: '#C4321F' }} /> תחזית</span>
        </div>
      </Card>

      {/* forecast */}
      <Card title="תחזית — אם המגמה תימשך" icon={<Alert width={18} height={18} className="text-neg" />}>
        <p className="text-[13px] leading-relaxed text-bux-green-dark/80">
          בקצב הנוכחי (ממוצע <b>{shekel(s.bizAvgNet)}</b> לחודש בעסק), עו״ש העסק צפוי להגיע בעוד 3 חודשים לכ-
        </p>
        <div className="mt-2 text-center">
          <Money value={s.bizForecast3} strong className="!text-3xl" />
        </div>
        <p className="mt-3 rounded-2xl bg-bux-yellow/15 px-3 py-2.5 text-[12px] leading-relaxed text-bux-green-dark/80">
          💡 חדשות טובות: שתי הלוואות מזרחי (₪1,614/חודש יחד) מסתיימות סביב מאי 2026. אם תפנה את הסכום הזה להקטנת המינוס במקום להוצאות חדשות — אתה הופך את המגמה.
        </p>
      </Card>

      {/* monthly table */}
      <Card title="טבלה חודשית מלאה">
        {showTable ? (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] nums">
              <thead>
                <tr className="text-bux-green-dark/50">
                  <th className="py-1 text-right font-bold">חודש</th>
                  <th className="py-1 text-left font-bold">נטו עסק</th>
                  <th className="py-1 text-left font-bold">עו״ש עסק</th>
                  <th className="py-1 text-left font-bold">עו״ש אישי</th>
                </tr>
              </thead>
              <tbody>
                {h.map((m) => (
                  <tr key={m.month} className="border-t border-bux-green/8">
                    <td className="py-1.5 text-right font-semibold text-bux-green-dark">{m.label}</td>
                    <td className="py-1.5 text-left"><Money value={m.bizNet} /></td>
                    <td className="py-1.5 text-left"><Money value={m.bizEnd} /></td>
                    <td className="py-1.5 text-left"><Money value={m.perEnd} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <button onClick={() => setShowTable(true)} className="press w-full rounded-xl bg-bux-green/8 py-2.5 text-[13px] font-bold text-bux-green no-print">
            הצג טבלה חודשית (10 חודשים)
          </button>
        )}
      </Card>

      <p className="px-2 text-center text-[11px] leading-snug text-bux-green-dark/40">
        מבוסס על דפי חשבון מזרחי (עסק 230235 + אישי 230227), יולי 2025–אפריל 2026. הפירוט המלא במאנדיי.
      </p>
    </div>
  );
}
