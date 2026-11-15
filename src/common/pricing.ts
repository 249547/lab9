/** All money is stored and calculated in cents. */
export const FREE_SHIPPING_THRESHOLD_CENTS = 10000;
export const FLAT_SHIPPING_CENTS = 599;

export interface Totals {
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  /** Amount left to spend for free shipping, or 0 once reached. */
  freeShippingGapCents: number;
}

export function computeTotals(subtotalCents: number): Totals {
  const qualifies = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS || subtotalCents === 0;
  const shippingCents = qualifies ? 0 : FLAT_SHIPPING_CENTS;
  return {
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    freeShippingGapCents: subtotalCents === 0 ? 0 : Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents),
  };
}
