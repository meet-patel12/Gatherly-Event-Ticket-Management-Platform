import Stripe from "stripe";

let cachedStripe: Stripe | null = null;
let cachedKey: string | undefined;

/**
 * Lazily initialize the Stripe SDK client so importing payment registries
 * never throws when STRIPE_SECRET_KEY is absent for non-Stripe flows.
 */
export function getStripeClient(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is required");
  }
  if (!cachedStripe || cachedKey !== secretKey) {
    cachedStripe = new Stripe(secretKey, {
      apiVersion: "2026-07-29.dahlia",
      typescript: true,
    });
    cachedKey = secretKey;
  }
  return cachedStripe;
}

export const stripe: Stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    const client = getStripeClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
