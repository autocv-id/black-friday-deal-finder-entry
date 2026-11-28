// HTML for every page of Checked Friday. Every value is escaped before it
// goes into the page, and every figure is computed in score.js, so the
// screenshot and the code behind it always agree.

import { usd, percentOff, saved, verdictNote } from './score.js';
import { compareNote } from './compare.js';

const escape = (s) => String(s).replace(/[&<>\"']/g, (c) => `&#${c.charCodeAt(0)};`);
const day = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) +
  ' UTC';

export function verdictChip(v) {
  return `<span class="verdict verdict-${v.toLowerCase().replace(' ', '-')}">${escape(v)}</span>`;
}

export function dealCard(d) {
  return `<article class="card">
  <div class="card-top">
    <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
    ${verdictChip(d.verdict)}
  </div>
  <p class="meta">${escape(d.store)} · ${escape(d.category)}</p>
  <p class="price"><span class="now">${usd(d.price)}</span> <s class="was">${usd(d.was)}</s> <span class="off">${percentOff(d)}% off · save ${usd(saved(d))}</span></p>
  <p class="evidence">${escape(d.evidence)}</p>
  <p class="checked">Checked ${day(d.checked)} · ${escape(d.source)}</p>
  <p class="card-links"><a class="store-link" href="${escape(d.url)}" rel="noopener">Find it at ${escape(d.store)}</a> <a href="#/deal/${encodeURIComponent(d.id)}">Details</a></p>
</article>`;
}

export function dealRows(deals) {
  if (deals.length === 0)
    return '<p class="empty">No deal matches these filters. Clear the search or lower the minimum discount.</p>';
  return `<div class="grid">${deals.map(dealCard).join('')}</div>`;
}

export function showdownCard(g) {
  const rows = [...g.rows]
    .sort((a, b) => a.price - b.price)
    .map(
      (r) =>
        `<li><span>${escape(r.store)}</span><span class="num">${usd(r.price)}</span>${
          r === g.best ? '<span class="best-mark">Best price</span>' : ''
        }</li>`,
    )
    .join('');
  const prices = g.rows.map((r) => r.price);
  const gap = Math.round((Math.max(...prices) - Math.min(...prices)) * 100) / 100;
  const gapLine =
    gap > 0
      ? `Save ${usd(gap)} by picking the cheapest store`
      : 'Same price at every store we checked';
  return `<article class="card showdown">
  <h3><a href="#/compare/${encodeURIComponent(g.key)}">${escape(g.title)}</a></h3>
  <p class="meta">${g.rows.length} stores checked · ${escape(compareNote(g))}</p>
  <ul class="versus">${rows}</ul>
  <p class="checked">${escape(gapLine)}</p>
</article>`;
}

export function listPage(deals, shown, state, counts) {
  const newLow = deals.filter((d) => d.verdict === 'NEW LOW').length;
  const inflated = deals.filter((d) => d.verdict === 'INFLATED').length;
  const topNewLow = [...deals]
    .filter((d) => d.verdict === 'NEW LOW')
    .sort((a, b) => saved(b) - saved(a))
    .slice(0, 3);
  const windowHtml = topNewLow
    .map(
      (d) =>
        `<div class="mini"><span class="t">${escape(d.title)}</span><span class="p">${usd(d.price)}</span><span class="o">${percentOff(d)}% off</span></div>`,
    )
    .join('');
  const showdownHtml = counts.showdowns.length
    ? `<section class="ground-surface" aria-label="Same product, different stores"><div class="wrap"><h2>Same product, different stores</h2>
<p class="section-note">We checked the same product at two or more stores. The cheapest one wins.</p>
<div class="grid">${counts.showdowns.slice(0, 3).map(showdownCard).join('')}</div>
<p><a class="btn btn--secondary" href="#/compare">See every showdown</a></p></div></section>`
    : '';
  return `<section class="hero" data-enter aria-labelledby="hero-h"><div class="wrap hero-grid">
  <div class="hero-text">
    <h1 id="hero-h">Black Friday deals, checked today</h1>
    <p class="lede">${deals.length} deals at ${counts.stores} stores, checked 28 Nov 2026. Every price read at the store, every verdict our own.</p>
  </div>
  <div class="hero-art" aria-hidden="true">
    <div class="hero-window">${windowHtml}</div>
    <div class="hero-result"><span class="big">${usd(counts.totalSaved)}</span><span class="cap">saved across ${deals.length} checked deals — ${newLow} new lows, ${inflated} inflated prices called out</span></div>
  </div>
</div></section>
<section class="board" aria-label="Deals"><div class="wrap">
<h2 class="sr-only">All deals</h2>
<section aria-label="Filters" class="controls">
  <label>Search <input id="q" type="search" value="${escape(state.q)}" placeholder="Search products, stores"></label>
  <label>Category <select id="category">${counts.categories
    .map((c) => `<option${c === state.category ? ' selected' : ''}>${escape(c)}</option>`)
    .join('')}</select></label>
  <label>Store <select id="store">${counts.storesList
    .map((s) => `<option${s === state.store ? ' selected' : ''}>${escape(s)}</option>`)
    .join('')}</select></label>
  <label>Min discount <select id="minOff">
    ${[0, 20, 30, 40, 50]
      .map((m) => `<option value="${m}"${state.minOff === m ? ' selected' : ''}>${m === 0 ? 'Any' : m + '% or more'}</option>`)
      .join('')}
  </select></label>
  <label>Sort <select id="sort">
    ${[
      ['verdict', 'Best verdict first'],
      ['off', 'Biggest % off'],
      ['saved', 'Most dollars saved'],
      ['price-asc', 'Lowest price'],
      ['price-desc', 'Highest price'],
    ]
      .map(([v, l]) => `<option value="${v}"${state.sort === v ? ' selected' : ''}>${l}</option>`)
      .join('')}
  </select></label>
  <label class="check"><input id="realOnly" type="checkbox"${state.realOnly ? ' checked' : ''}> Real deals only</label>
</section>
<p class="count" role="status">${shown.length} of ${deals.length} deals</p>
${dealRows(shown)}
</div></section>
${showdownHtml}
<section class="moment"><div class="wrap"><p class="statement">A discount is only real if the usual price was real.</p></div></section>`;
}

export function dealPage(d, siblings) {
  const sib =
    siblings.length > 1
      ? `<section><h2>Same product at other stores</h2><ul class="versus">${siblings
          .filter((s) => s.id !== d.id)
          .map(
            (s) =>
              `<li><span>${escape(s.store)}</span><span class="num">${usd(s.price)}</span><a href="#/deal/${encodeURIComponent(
                s.id,
              )}">Details</a></li>`,
          )
          .join('')}</ul></section>`
      : '';
  return `<div class="wrap page"><p><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top"><h1>${escape(d.title)}</h1>${verdictChip(d.verdict)}</div>
  <p class="meta">${escape(d.store)} · ${escape(d.category)}</p>
  <p class="price big"><span class="now">${usd(d.price)}</span> <s class="was">${usd(d.was)}</s> <span class="off">${percentOff(d)}% off · save ${usd(saved(d))}</span></p>
  <p class="verdict-line"><strong>Verdict: ${escape(d.verdict)}.</strong> ${escape(verdictNote(d.verdict))}</p>
  <p class="evidence">${escape(d.evidence)}</p>
  <dl class="facts">
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd class="num">${usd(d.price)}</dd>
    <dt>Usual price</dt><dd class="num">${usd(d.was)}</dd>
    <dt>Discount</dt><dd class="num">${percentOff(d)}% off, save ${usd(saved(d))}</dd>
    <dt>Checked</dt><dd>${day(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
    <dt>Price history</dt><dd>${escape(d.history || 'Unknown')}</dd>
  </dl>
  <p><a class="store-link primary" href="${escape(d.url)}" rel="noopener">Find it at ${escape(d.store)}</a></p>
</article>
${sib}</div>`;
}

export function comparePage(groups) {
  if (!groups.length) return '<div class="wrap page"><h1>Showdowns</h1><p class="empty">No product was checked at two stores.</p></div>';
  return `<div class="wrap page"><h1>Same product, different stores</h1>
<h2 class="sr-only">All showdowns</h2>
<p class="lede">${groups.length} products checked at two or more stores. Prices are the ones we read on 28 Nov 2026.</p>
<div class="grid">${groups.map(showdownCard).join('')}</div></div>`;
}

export function compareDetail(g) {
  const rows = [...g.rows]
    .sort((a, b) => a.price - b.price)
    .map(
      (r) => `<li class="versus-row"><span>${escape(r.store)}</span><span class="num">${usd(r.price)}</span><span>${percentOff(r)}% off</span>${
        r === g.best ? '<span class="best-mark">Best price</span>' : ''
      }<a href="#/deal/${encodeURIComponent(r.id)}">Details</a> <a href="${escape(r.url)}" rel="noopener">Store</a></li>`,
    )
    .join('');
  return `<div class="wrap page"><p><a href="#/compare">&larr; All showdowns</a></p>
<h1>${escape(g.title)}</h1>
<p class="lede">${escape(compareNote(g))} — a ${usd(g.gap)} spread between the cheapest and priciest store we checked.</p>
<ul class="versus detail-versus">${rows}</ul></div>`;
}

export function missingPage() {
  return '<div class="wrap page"><h1>Not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p></div>';
}
