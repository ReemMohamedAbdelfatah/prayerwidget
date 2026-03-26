// src/auth/authService.js
// Handles all authentication logic via Supabase
import { supabase } from "../supabaseClient.js";

// Session state
let currentUser = null;

/**
 * Sign up a new user with email and password.
 * Supabase sends a confirmation email automatically.
 */
export async function signUp(email, password, displayName) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
    },
  });

  if (error) throw error;
  return data;
}

/**
 * Sign in an existing user.
 */
export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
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
  const { error } = await supabase.auth.resetPasswordForEmail(email);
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
