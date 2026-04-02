// src/auth/authService.js
// Handles all authentication logic via Supabase
import { supabase } from "../supabaseClient.js";

// Session state
let currentUser = null;

/**
 * Convert low-level auth errors into actionable UI messages.
 */
export function getAuthErrorMessage(error, context = "generic") {
  const raw = String(error?.message || "").trim();
  const msg = raw.toLowerCase();
  const status = Number(error?.status);

  if (
    msg.includes("failed to fetch") ||
    msg.includes("network request failed") ||
    msg.includes("networkerror") ||
    msg.includes("load failed")
  ) {
    return "A system error occurred while processing your request. Please try again in a moment.";
  }

  if (msg.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your credentials and try again.";
  }

  if (msg.includes("email not confirmed")) {
    return "Your email is not verified yet. Please open the verification link in your inbox, then sign in.";
  }

  if (
    msg.includes("user already registered") ||
    msg.includes("already been registered") ||
    msg.includes("already registered") ||
    msg.includes("may already be registered")
  ) {
    return "This email is already registered. Try signing in or use Forgot password.";
  }

  if (msg.includes("signup is disabled")) {
    return "A system error occurred while creating your account. Please try again later.";
  }

  if (msg.includes("email address") && msg.includes("invalid")) {
    return "Please enter a valid email address.";
  }

  if (msg.includes("password") && msg.includes("weak")) {
    return "Password is too weak. Use at least 8 characters with a mix of letters and numbers.";
  }

  if (
    msg.includes("too many requests") ||
    status === 429 ||
    msg.includes("rate limit")
  ) {
    return "Too many attempts in a short time. Please wait a minute and try again.";
  }

  if (context === "signup") {
    return "We could not create your account due to a system error. Please try again shortly.";
  }
  if (context === "signin") {
    return "We could not sign you in due to a system error. Please try again shortly.";
  }
  if (context === "reset") {
    return "We could not process your reset request due to a system error. Please try again shortly.";
  }
  if (context === "session") {
    return "A system error occurred while restoring your session. Please sign in again.";
  }

  return "A system error occurred. Please try again shortly.";
}

/**
 * Sign up a new user with email and password.
 * Supabase sends a confirmation email automatically.
 */
export async function signUp(email, password, displayName) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: { display_name: displayName },
    },
  });

  if (error) throw error;

  // Supabase can return a user object with empty identities when email
  // already exists (to avoid account enumeration). Treat this as duplicate.
  const user = data?.user;
  const hasNoIdentities =
    Array.isArray(user?.identities) && user.identities.length === 0;

  if (!data || !user || hasNoIdentities) {
    throw new Error(
      "This email is already registered. Please sign in or use Forgot password.",
    );
  }

  return data;
}

/**
 * Sign in an existing user.
 */
export async function signIn(email, password) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) throw error;
  currentUser = data.user;
  return data;
}

/**
 * Sign out the current user.
 */
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  currentUser = null;
}

/**
 * Send a password reset email.
 */
export async function resetPassword(email) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail);
  if (error) throw error;
}

/**
 * Get the current session (restores session from storage).
 */
export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (data.session) {
    currentUser = data.session.user;
  }
  return data.session;
}

/**
 * Get the currently authenticated user.
 */
export function getCurrentUser() {
  return currentUser;
}

/**
 * Get display name from user metadata.
 */
export function getDisplayName() {
  return currentUser?.user_metadata?.display_name || "User";
}

/**
 * Listen for auth state changes (sign in, sign out, token refresh).
 */
export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    callback(event, session);
  });
}

/**
 * Get user subscription tier from user metadata.
 * Default is 'free'.
 */
export function getSubscriptionTier() {
  return currentUser?.user_metadata?.subscription_tier || "free";
}
