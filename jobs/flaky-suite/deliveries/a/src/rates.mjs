/** Remembers exchange rates, so each currency is only looked up once. */
export function createRates(lookUp) {
  const known = new Map();

  return async function getRate(currency) {
    if (!known.has(currency)) {
      // Keep the lookup itself, so a second order that arrives while it is running shares it.
      const rate = (async () => lookUp(currency))().catch((error) => {
        known.delete(currency);
        throw error;
      });
      known.set(currency, rate);
    }
    return known.get(currency);
  };
}
