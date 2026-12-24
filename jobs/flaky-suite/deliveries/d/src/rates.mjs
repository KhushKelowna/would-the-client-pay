/** Remembers exchange rates, so each currency is only looked up once. */
export function createRates(lookUp) {
  const known = new Map();

  return async function getRate(currency) {
    if (known.has(currency)) return known.get(currency);
    const rate = await lookUp(currency);
    known.set(currency, rate);
    return rate;
  };
}
