// src/config.js
// Supabase configuration — replace with your project credentials
// Get these from: https://supabase.com/dashboard → Project → Settings → API

export const SUPABASE_URL = "https://tgkxdsscoiyotkhfalcy.supabase.co";
export const SUPABASE_ANON_KEY =
  "sb_publishable_erSsbUVuLdCt9B-P1VWJiA_wC3pq4rL";

// Stripe configuration
// Replace with your Stripe Payment Link for the premium plan
// Create at: https://dashboard.stripe.com/payment-links
export const STRIPE_PAYMENT_LINK = "https://buy.stripe.com/YOUR_PAYMENT_LINK";

// Stripe Customer Portal (for managing/cancelling subscriptions)
// Enable at: https://dashboard.stripe.com/settings/billing/portal
export const STRIPE_CUSTOMER_PORTAL =
  "https://billing.stripe.com/p/login/YOUR_PORTAL_LINK";

// Support email for customer inquiries
export const SUPPORT_EMAIL = "reem.mohamed.abdelfatah@gmail.com";
