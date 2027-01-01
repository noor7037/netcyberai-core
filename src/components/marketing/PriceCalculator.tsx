'use client';

import { useState } from 'react';
import type { Plan } from '@/content/pricing';

// "What will our school pay?" The sum is the plan's own price (src/content/pricing.ts) times the students typed; this
// component holds no price. It is drawn with an answer already in it, so it reads before any script has loaded.
const MIN = 20;
const MAX = 5000;
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function PriceCalculator({ plans, start = 500 }: { plans: readonly Plan[]; start?: number }) {
  const [typed, setTyped] = useState(String(start));
  const students = Math.max(0, Math.min(MAX, Math.floor(Number(typed) || 0)));
  return (
    <div className="rounded-3xl border border-slate/10 bg-white p-6 sm:p-8">
      <label htmlFor="calc-students" className="font-bold text-slate">
        How many students are enrolled?
      </label>
      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center">
        <input
          id="calc-students"
          type="number"
          inputMode="numeric"
          min={MIN}
          max={MAX}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          className="min-h-[48px] w-32 rounded-xl border border-slate/30 bg-white px-4 text-xl font-bold tabular-nums text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-royal"
        />
        <input
          type="range"
          aria-label="Number of students"
          min={MIN}
          max={MAX}
          step={10}
          value={Math.max(MIN, students)}
          onChange={(e) => setTyped(e.target.value)}
          className="h-11 w-full min-w-0 flex-1 accent-royal"
        />
      </div>
      <dl aria-live="polite" className="mt-6 divide-y divide-slate/10 border-t border-slate/10">
        {plans
          .filter((p) => p.price)
          .map((p) => (
            <div key={p.id} className="grid grid-cols-2 items-baseline gap-x-4 gap-y-1 py-4 max-sm:grid-cols-[auto_1fr] sm:grid-cols-3">
              <dt className="font-bold text-slate">{p.name}</dt>
              <dd className="text-right text-2xl font-extrabold tabular-nums text-slate sm:text-left">
                {inr(p.price!.monthly * students)} <span className="whitespace-nowrap text-sm font-semibold text-slate/70">a month</span>
              </dd>
              <dd className="col-span-2 text-sm text-slate/70 sm:col-span-1 sm:text-right">or {inr(p.price!.yearly * students)} for the whole year</dd>
            </div>
          ))}
      </dl>
      <p className="mt-4 text-sm text-slate/70">Paying for the year gives you two months free. Meta charges for WhatsApp messages separately, at its own rate.</p>
    </div>
  );
}
