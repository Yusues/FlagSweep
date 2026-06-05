// Example code that reads a couple of feature flags.
import { flags } from "./client";

export function renderCheckout(userId: string) {
  if (flags.variation("new-checkout-flow", userId, false)) {
    return renderNewCheckout(userId);
  }
  const pricing = flags.variation("checkout-v2-pricing", userId, "control");
  return renderLegacyCheckout(pricing);
}

function renderNewCheckout(_userId: string) {
  return "new-checkout";
}

function renderLegacyCheckout(_pricing: string) {
  return "legacy-checkout";
}
