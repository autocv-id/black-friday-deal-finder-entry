// Router and wiring for Checked Friday. Hash routes, no network, no build
// step. window.__shotReady is false while a page renders and true once it
// is on screen, so a screenshot script knows when to capture.
//
//   #/                       the board, with search and filters
//   #/?q=&category=&store=   a filtered board, with an address of its own
//   #/deal/<id>              one deal, with its evidence and verdict
//   #/compare                every cross-store showdown
//   #/compare/<productKey>   one product at every store we checked

import { deals } from './data.js';
import { applyFilters, categoriesOf, storesOf, stateFromHash, stateToQuery } from './filters.js';
import { sortDeals, saved } from './score.js';
import { groupByProduct, showdowns } from './compare.js';
import { listPage, dealPage, comparePage, compareDetail, missingPage } from './views.js';

const app = document.getElementById('app');
const groups = groupByProduct(deals);
const showdownList = showdowns(deals);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Dealt moment (word-highlight): each word of the statement turns to full
// ink as it crosses the middle of the screen, and runs back on the way up.
// Under reduced motion every word is lit from the start.
function armMoment() {
  const st = app.querySelector('.statement');
  if (!st || st.dataset.armed) return;
  st.dataset.armed = '1';
  const words = st.textContent.trim().split(/\s+/);
  st.innerHTML = words
    .map((w) => `<span class="w${w === 'real.' ? ' strong' : ''}">${w}</span>`)
    .join(' ');
  if (reducedMotion) st.querySelectorAll('.w').forEach((w) => w.classList.add('lit'));
}
function lightMoment() {
  if (reducedMotion) return;
  const st = app.querySelector('.statement');
  if (!st) return;
  const mid = window.innerHeight * 0.5;
  st.querySelectorAll('.w').forEach((w) => {
    const r = w.getBoundingClientRect();
    w.classList.toggle('lit', r.top + r.height / 2 < mid);
  });
}
let momentTick = false;
window.addEventListener(
  'scroll',
  () => {
    if (momentTick) return;
    momentTick = true;
    requestAnimationFrame(() => {
      momentTick = false;
      lightMoment();
    });
  },
  { passive: true },
);

function counts() {
  return {
    stores: new Set(deals.map((d) => d.store)).size,
    categories: categoriesOf(deals),
    storesList: storesOf(deals),
    showdowns: showdownList,
    totalSaved: deals.reduce((s, d) => s + saved(d), 0),
  };
}

function wireControls(state) {
  const go = (next) => {
    location.hash = `#/${stateToQuery(next)}`;
  };
  const q = app.querySelector('#q');
  const category = app.querySelector('#category');
  const store = app.querySelector('#store');
  const minOff = app.querySelector('#minOff');
  const sort = app.querySelector('#sort');
  const realOnly = app.querySelector('#realOnly');
  if (!q) return;
  // Search re-renders the board in place; renderBoardRows puts the cursor
  // back at the end of the box so typing never loses focus.
  q.addEventListener('input', () => {
    state.q = q.value;
    renderBoardRows(state);
  });
  const change = () => {
    state.category = category.value;
    state.store = store.value;
    state.minOff = Number(minOff.value);
    state.sort = sort.value;
    state.realOnly = realOnly.checked;
    go(state);
  };
  category.addEventListener('change', change);
  store.addEventListener('change', change);
  minOff.addEventListener('change', change);
  sort.addEventListener('change', change);
  realOnly.addEventListener('change', change);
}

function renderBoardRows(state) {
  // Full re-render of the board body after a search keystroke: cheap at
  // this size, and it keeps the count and the rows in agreement.
  const shown = sortDeals(applyFilters(deals, state), state.sort);
  const html = listPage(deals, shown, state, counts());
  const scroll = window.scrollY;
  app.innerHTML = html;
  wireControls(state);
  armMoment();
  lightMoment();
  const q = app.querySelector('#q');
  if (q) {
    q.focus();
    q.setSelectionRange(q.value.length, q.value.length);
  }
  window.scrollTo(0, scroll);
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const dealMatch = hash.match(/^#\/deal\/([^/?]+)/);
  const compareMatch = hash.match(/^#\/compare\/([^/?]+)/);
  if (dealMatch) {
    const found = deals.find((d) => d.id === decodeURIComponent(dealMatch[1]));
    document.title = `${found ? found.title : 'Not found'} | Checked Friday`;
    if (found) {
      const sib = deals.filter((d) => (d.productKey || d.id) === (found.productKey || found.id));
      app.innerHTML = dealPage(found, sib);
    } else {
      app.innerHTML = missingPage();
    }
  } else if (compareMatch) {
    const g = groups.find((x) => x.key === decodeURIComponent(compareMatch[1]));
    document.title = `${g ? g.title : 'Not found'} | Checked Friday`;
    app.innerHTML = g ? compareDetail({ ...g, best: [...g.rows].sort((a, b) => a.price - b.price)[0] }) : missingPage();
  } else if (hash.startsWith('#/compare')) {
    document.title = 'Showdowns | Checked Friday';
    app.innerHTML = comparePage(groups);
  } else {
    const state = stateFromHash(hash);
    const shown = sortDeals(applyFilters(deals, state), state.sort);
    document.title = 'Checked Friday — Black Friday deals, checked 28 Nov 2026';
    app.innerHTML = listPage(deals, shown, state, counts());
    wireControls(state);
  }
  window.scrollTo(0, 0);
  armMoment();
  lightMoment();
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
