'use client';

import { AssetAccount } from '@/lib/types';
import {
  ASSET_TYPE_LABEL,
  ASSET_TYPE_COLOR,
  ASSET_TYPE_ORDER,
  summarizeAssets,
} from '@/lib/assets';
import { shekel } from '@/lib/format';
import { Card, Pill } from './ui';
import Donut from './Donut';
import { Diamond } from './Icons';

export default function AssetsView({ assets }: { assets: AssetAccount[] }) {
  const s = summarizeAssets(assets);
  const asOf = assets[0]?.asOf;

  if (!assets.length) {
    return (
      <Card title="הנכסים שלי" icon={<Diamond width={18} height={18} />}>
        <p className="py-6 text-center text-[13px] text-bux-green-dark/50">
          עדיין אין נכסים. כאן יופיע ההון הפרטי שלך — פנסיה, גמל, קרנות השתלמות והשקעות.
        </p>
      </Card>
    );
  }

  const slices = s.byType.map((t) => ({
    key: t.type,
    label: ASSET_TYPE_LABEL[t.type],
    amount: t.amount,
    color: ASSET_TYPE_COLOR[t.type],
  }));

  return (
    <div className="space-y-4">
      {/* hero total */}
      <section className="board print-block relative overflow-hidden rounded-3xl p-5 text-white shadow-card animate-fade-up">
        <div className="absolute right-4 top-4 h-1 w-12 rounded-full bg-bux-yellow" />
        <div className="flex items-center gap-2 text-bux-yellow/90">
          <Diamond width={18} height={18} />
          <span className="text-[13px] font-bold">ההון הפרטי שלך</span>
        </div>
        <div className="mt-2 display text-5xl font-bold nums">{shekel(s.total)}</div>
        <p className="mt-1 text-[12px] text-white/55">
          סך החיסכון המצטבר{asOf ? ` · נכון ל-${asOf.split('-').reverse().join('.')}` : ''}
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-white/10 px-2 py-2.5">
            <div className="display text-base font-bold nums text-bux-yellow">{shekel(s.active)}</div>
            <div className="text-[10px] text-white/60">פעיל</div>
          </div>
          <div className="rounded-2xl bg-white/10 px-2 py-2.5">
            <div className="display text-base font-bold nums text-white/85">{shekel(s.inactive)}</div>
            <div className="text-[10px] text-white/60">לא פעיל</div>
          </div>
          <div className="rounded-2xl bg-white/10 px-2 py-2.5">
            <div className="display text-base font-bold nums text-white/85">{assets.filter((a) => a.balance > 0).length}</div>
            <div className="text-[10px] text-white/60">חשבונות</div>
          </div>
        </div>
      </section>

      {/* breakdown donut */}
      <Card title="פיזור לפי סוג">
        <Donut slices={slices} centerValue={shekel(s.total)} centerLabel="סה״כ" />
      </Card>

      {/* by company */}
      <Card title="פיזור לפי חברה">
        {s.byCompany.map((c) => (
          <div key={c.company} className="flex items-center justify-between py-1.5">
            <span className="text-[14px] text-bux-green-dark/80">{c.company}</span>
            <div className="flex items-center gap-2">
              <span className="display nums font-semibold text-bux-green-dark">{shekel(c.amount)}</span>
              <span className="w-10 text-left text-[11px] text-bux-green/50 nums">
                {Math.round((c.amount / s.total) * 100)}%
              </span>
            </div>
          </div>
        ))}
      </Card>

      {/* accounts grouped by type */}
      {ASSET_TYPE_ORDER.filter((t) => assets.some((a) => a.type === t)).map((type) => {
        const list = assets.filter((a) => a.type === type);
        const sub = list.reduce((x, a) => x + a.balance, 0);
        return (
          <Card
            key={type}
            title={ASSET_TYPE_LABEL[type]}
            icon={<span className="h-3 w-3 rounded-full" style={{ background: ASSET_TYPE_COLOR[type], display: 'inline-block' }} />}
            right={<span className="display nums text-[15px] font-bold text-bux-green-dark">{shekel(sub)}</span>}
          >
            <div className="space-y-2">
              {list
                .slice()
                .sort((a, b) => b.balance - a.balance)
                .map((a) => (
                  <div key={a.id} className="rounded-2xl bg-bux-cream/60 px-3 py-2.5 hairline">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[14px] font-bold text-bux-green-dark">{a.company}</span>
                          {a.active ? (
                            <Pill tone="good">פעיל</Pill>
                          ) : (
                            <Pill tone="neutral">לא פעיל</Pill>
                          )}
                          {a.hasLoan && <Pill tone="warn">הלוואה</Pill>}
                        </div>
                        <div className="mt-0.5 text-[11px] text-bux-green-dark/50" dir="ltr">
                          {a.policy}
                        </div>
                        {a.source && (
                          <div className="text-[11px] text-bux-green-dark/55">מקור: {a.source}</div>
                        )}
                        {a.notes && (
                          <div className="text-[11px] text-bux-green-dark/45">{a.notes}</div>
                        )}
                      </div>
                      <div className="shrink-0 text-left">
                        <div className="display nums font-bold text-bux-green-dark">{shekel(a.balance)}</div>
                        {a.yearDeposit > 0 && (
                          <div className="text-[10px] text-pos">הופקד השנה {shekel(a.yearDeposit)}</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </Card>
        );
      })}

      <p className="px-2 text-center text-[11px] leading-snug text-bux-green-dark/40">
        נתוני התיק מתוך דוח סוכנות הביטוח. לעדכון — שלח דוח חדש ואעדכן את היתרות.
      </p>
    </div>
  );
}
