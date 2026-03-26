// src/subscription/subscriptionService.js
// Manages subscription status via Supabase `subscriptions` table
import { supabase } from "../supabaseClient.js";

// Cached subscription state
let cachedSubscription = null;

/**
 * Fetch the current user's subscription from Supabase.
 * Returns { tier, status, current_period_end } or a free default.
 */
export async function fetchSubscription(userId) {
  if (!userId) return freeTier();

  const { data, error } = await supabase
    .from("subscriptions")
    .select("tier, status, current_period_end, stripe_customer_id")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Subscription fetch error:", error.message);
    return freeTier();
  }

  if (!data) return freeTier();

  // Check if subscription has expired
  if (
    data.current_period_end &&
    new Date(data.current_period_end) < new Date()
  ) {
    return freeTier();
  }

  cachedSubscription = {
    tier: data.tier || "premium",
    status: data.status,
    currentPeriodEnd: data.current_period_end,
    stripeCustomerId: data.stripe_customer_id,
  };

  return cachedSubscription;
}

/**
 * Get cached subscription (no network call).
 */
export function getCachedSubscription() {
  return cachedSubscription || freeTier();
}

/**
 * Check if user has premium access.
 */
export function isPremium() {
  return (
    cachedSubscription?.tier === "premium" &&
    cachedSubscription?.status === "active"
  );
}

/**
 * Clear cached subscription (on sign out).
 */
export function clearSubscriptionCache() {
  cachedSubscription = null;
}

function freeTier() {
  return {
    tier: "free",
    status: "none",
    currentPeriodEnd: null,
    stripeCustomerId: null,
  };
}

/**
 * Build the Stripe Checkout URL with prefilled user info.
 * Uses Stripe Payment Links which support client_reference_id for matching.
 */
export function buildCheckoutUrl(paymentLink, user) {
  const url = new URL(paymentLink);
  if (user?.email) {
    url.searchParams.set("prefilled_email", user.email);
  }
  if (user?.id) {
    url.searchParams.set("client_reference_id", user.id);
  }
  return url.toString();
}

/**
 * Build Stripe Customer Portal URL.
 */
export function buildPortalUrl(portalLink, customerEmail) {
  const url = new URL(portalLink);
  if (customerEmail) {
    url.searchParams.set("prefilled_email", customerEmail);
  }
  return url.toString();
}
