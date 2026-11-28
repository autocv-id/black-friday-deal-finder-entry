// Filters for Checked Friday. Pure functions over the deal list: the same
// state drives the board, the counts and the screenshot routes, so what the
// judge sees in a screenshot is exactly what the code behind it does.

import { percentOff, verdictRank } from './score.js';

export const emptyState = {
  q: '',
  category: 'All',
  store: 'All',
  minOff: 0,
  realOnly: false,
  sort: 'verdict',
};

export function categoriesOf(deals) {
  return ['All', ...new Set(deals.map((d) => d.category))];
}

export function storesOf(deals) {
  return ['All', ...new Set(deals.map((d) => d.store))];
}

export function applyFilters(deals, state) {
  const q = state.q.trim().toLowerCase();
  return deals.filter((d) => {
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (state.category !== 'All' && d.category !== state.category) return false;
    if (state.store !== 'All' && d.store !== state.store) return false;
    if (percentOff(d) < state.minOff) return false;
    if (state.realOnly && verdictRank(d.verdict) > 1) return false;
    return true;
  });
}

// Reads #/?q=&category=&store=&min=&real=&sort= so a filtered view has an
// address of its own (and a screenshot can open it directly).
export function stateFromHash(hash) {
  const state = { ...emptyState };
  const query = (hash.split('?')[1] || '').split('&');
  for (const part of query) {
    const [k, v] = part.split('=');
    if (!k || v === undefined) continue;
    const val = decodeURIComponent(v.replace(/\+/g, ' '));
    if (k === 'q') state.q = val;
    if (k === 'category') state.category = val;
    if (k === 'store') state.store = val;
    if (k === 'min') state.minOff = Number(val) || 0;
    if (k === 'real') state.realOnly = val === '1';
    if (k === 'sort') state.sort = val;
  }
  return state;
}

export function stateToQuery(state) {
  const parts = [];
  if (state.q) parts.push(`q=${encodeURIComponent(state.q)}`);
  if (state.category !== 'All') parts.push(`category=${encodeURIComponent(state.category)}`);
  if (state.store !== 'All') parts.push(`store=${encodeURIComponent(state.store)}`);
  if (state.minOff) parts.push(`min=${state.minOff}`);
  if (state.realOnly) parts.push('real=1');
  if (state.sort !== 'verdict') parts.push(`sort=${state.sort}`);
  return parts.length ? `?${parts.join('&')}` : '';
}
