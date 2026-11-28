// Pricing math for Checked Friday. Every figure on the site comes from these
// two numbers only: the sale price and the usual price. Nothing is typed in
// by hand, so a discount can never disagree with its two prices.

export const usd = (n) => `$${Number(n).toLocaleString('en-US')}`;

export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);

export const saved = (d) => d.was - d.price;

// Verdict order, best first. "Real deals only" keeps the top two tiers.
export const VERDICTS = ['NEW LOW', 'STRONG', 'ROUTINE', 'INFLATED'];

export const verdictRank = (v) => {
  const i = VERDICTS.indexOf(v);
  return i === -1 ? 99 : i;
};

export const verdictNote = (v) => {
  switch (v) {
    case 'NEW LOW':
      return 'Lowest price we could find for this product in 2026';
    case 'STRONG':
      return 'Well below the price this product usually sells at';
    case 'ROUTINE':
      return 'A common sale price for this product, seen before';
    case 'INFLATED':
      return 'Discount measured against a list price this product rarely sells at';
    default:
      return '';
  }
};

// Sort keys the shopper can pick. "Best verdict" puts NEW LOW first, then
// biggest percentage off, then biggest dollars saved.
export function sortDeals(list, key) {
  const rows = [...list];
  switch (key) {
    case 'off':
      return rows.sort((a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a));
    case 'saved':
      return rows.sort((a, b) => saved(b) - saved(a) || percentOff(b) - percentOff(a));
    case 'price-asc':
      return rows.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return rows.sort((a, b) => b.price - a.price);
    case 'verdict':
    default:
      return rows.sort(
        (a, b) =>
          verdictRank(a.verdict) - verdictRank(b.verdict) ||
          percentOff(b) - percentOff(a),
      );
  }
}
