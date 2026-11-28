// Cross-store comparison for Checked Friday. Deals that share a productKey
// are the same product at different stores. A showdown only counts when at
// least two stores list the same product, with prices we checked ourselves.

import { percentOff } from './score.js';

export function groupByProduct(deals) {
  const groups = new Map();
  for (const d of deals) {
    const key = d.productKey || d.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(d);
  }
  return [...groups.entries()]
    .map(([key, rows]) => ({ key, title: rows[0].title, rows }))
    .filter((g) => g.rows.length >= 2);
}

export function bestOf(group) {
  return [...group.rows].sort((a, b) => a.price - b.price)[0];
}

// Dollars to two decimals: 599.99 - 599 must read $0.99, never $0.9900000000000091.
export const moneyGap = (a, b) => Math.round((a - b) * 100) / 100;

// A showdown is worth showing when the stores disagree by at least $1.
// A $0 gap is still a real result — same price everywhere — and the compare
// page lists it as such; only the home section leads with the priced gaps.
export function showdowns(deals) {
  return groupByProduct(deals)
    .map((g) => {
      const prices = g.rows.map((r) => r.price);
      const best = bestOf(g);
      const worst = Math.max(...prices);
      return { ...g, best, gap: moneyGap(worst, best.price), worst };
    })
    .filter((g) => g.gap >= 1)
    .sort((a, b) => b.gap - a.gap);
}

export function compareRows(group) {
  return [...group.rows].sort((a, b) => a.price - b.price);
}

export function compareNote(group) {
  const best = bestOf(group);
  const others = group.rows.filter((r) => r !== best);
  const next = Math.min(...others.map((r) => r.price));
  const gap = moneyGap(next, best.price);
  if (gap <= 0) return 'Same price at every store we checked';
  return `${best.store} is $${gap} cheaper than the next store we checked (${percentOff(best)}% off)`;
}
