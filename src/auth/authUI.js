// src/auth/authUI.js
// Handles auth screen interactions — runs in the renderer process
import {
  signUp,
  signIn,
  signOut,
  resetPassword,
  getSession,
  getDisplayName,
  onAuthStateChange,
  getAuthErrorMessage,
} from "./authService.js";

let onAuthSuccess = null;

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Initialize auth UI — checks for existing session and restores it.
 * Defaults to guest mode on startup; users can sign in from settings.
 * @param {Function} onSuccess — called with user when authenticated (or null for guest)
 */
export async function initAuth(onSuccess) {
  onAuthSuccess = onSuccess;

  // Listen for auth state changes during the session
  onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" && session?.user) {
      hideAuthScreens();
      onAuthSuccess?.(session.user);
    } else if (event === "SIGNED_OUT") {
      // Don't show login automatically; remain in guest mode
      onAuthSuccess?.(null);
    }
  });

  // Check for existing session silently and restore if found
  try {
    const session = await getSession();
    if (session?.user) {
      hideAuthScreens();
      onAuthSuccess?.(session.user);
      return;
    }
  } catch (e) {
    window.logger?.warn(
      "Session check failed, starting in guest mode:",
      getAuthErrorMessage(e, "session"),
    );
  }

  // Default to guest mode; hide auth screens and start app
  hideAuthScreens();
  onAuthSuccess?.(null);
}

function showLoginScreen(message) {
  hideAllAuthForms();
  document.getElementById("auth-container").style.display = "flex";
  document.getElementById("auth-login").style.display = "block";
  // Show a verification/info banner on the login screen if provided
  const successEl = document.querySelector("#auth-login .auth-success");
  if (successEl) {
    if (message) {
      successEl.textContent = message;
      successEl.style.display = "block";
    } else {
      successEl.style.display = "none";
    }
  }
  bindLoginEvents();
}

/**
 * Show the login screen from external modules.
 */
export function showAuthLogin() {
  showLoginScreen();
}

function showSignUpScreen() {
  hideAllAuthForms();
  document.getElementById("auth-container").style.display = "flex";
  document.getElementById("auth-signup").style.display = "block";
  bindSignUpEvents();
}

function showForgotPasswordScreen() {
  hideAllAuthForms();
  document.getElementById("auth-container").style.display = "flex";
  document.getElementById("auth-forgot").style.display = "block";
  bindForgotEvents();
}

function hideAllAuthForms() {
  const forms = document.querySelectorAll(".auth-form");
  forms.forEach((f) => (f.style.display = "none"));
  clearAuthErrors();
}

function hideAuthScreens() {
  const container = document.getElementById("auth-container");
  if (container) container.style.display = "none";
}

function showAuthError(formId, message) {
  const errorEl = document.querySelector(`#${formId} .auth-error`);
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.style.display = "block";
  }
}

function clearAuthErrors() {
  document.querySelectorAll(".auth-error").forEach((el) => {
    el.textContent = "";
    el.style.display = "none";
  });
}

function setButtonLoading(btn, loading) {
  if (loading) {
    btn.dataset.originalText = btn.textContent;
    btn.textContent = "Please wait...";
    btn.disabled = true;
  } else {
    btn.textContent = btn.dataset.originalText || btn.textContent;
    btn.disabled = false;
  }
}

// ---------- LOGIN ----------
function bindLoginEvents() {
  const form = document.getElementById("login-form");
  const signUpLink = document.getElementById("link-to-signup");
  const forgotLink = document.getElementById("link-to-forgot");
  const skipLink = document.getElementById("link-skip-login");

  // Remove old listeners by cloning
  const newForm = form.cloneNode(true);
  form.parentNode.replaceChild(newForm, form);

  newForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAuthErrors();
    const email = newForm.querySelector("#login-email").value.trim();
    const password = newForm.querySelector("#login-password").value;
    const btn = newForm.querySelector(".auth-submit-btn");

    if (!email || !password) {
      showAuthError("auth-login", "Please fill in all fields.");
      return;
    }

    if (!isValidEmail(email)) {
      showAuthError("auth-login", "Please enter a valid email address.");
      return;
    }

    setButtonLoading(btn, true);
    try {
      const data = await signIn(email, password);
      hideAuthScreens();
      onAuthSuccess?.(data.user);
    } catch (err) {
      showAuthError("auth-login", getAuthErrorMessage(err, "signin"));
    } finally {
      setButtonLoading(btn, false);
    }
  });

  // Navigation links
  document.getElementById("link-to-signup")?.addEventListener("click", (e) => {
    e.preventDefault();
    showSignUpScreen();
  });
  document.getElementById("link-to-forgot")?.addEventListener("click", (e) => {
    e.preventDefault();
    showForgotPasswordScreen();
  });
  document.getElementById("link-skip-login")?.addEventListener("click", (e) => {
    e.preventDefault();
    hideAuthScreens();
    onAuthSuccess?.(null); // guest mode
  });
}

// ---------- SIGN UP ----------
function bindSignUpEvents() {
  const form = document.getElementById("signup-form");
  const loginLink = document.getElementById("link-to-login-from-signup");

  const newForm = form.cloneNode(true);
  form.parentNode.replaceChild(newForm, form);

  newForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAuthErrors();
    const name = newForm.querySelector("#signup-name").value.trim();
    const email = newForm.querySelector("#signup-email").value.trim();
    const password = newForm.querySelector("#signup-password").value;
    const confirmPassword = newForm.querySelector(
      "#signup-confirm-password",
    ).value;
    const btn = newForm.querySelector(".auth-submit-btn");

    if (!name || !email || !password || !confirmPassword) {
      showAuthError("auth-signup", "Please fill in all fields.");
      return;
    }

    if (!isValidEmail(email)) {
      showAuthError("auth-signup", "Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      showAuthError("auth-signup", "Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      showAuthError("auth-signup", "Passwords do not match.");
      return;
    }

    setButtonLoading(btn, true);
    try {
      await signUp(email.toLowerCase(), password, name);
      // Redirect to login with verification message
      showLoginScreen(
        "Account created! Please check your email to verify your account before signing in.",
      );
    } catch (err) {
      showAuthError("auth-signup", getAuthErrorMessage(err, "signup"));
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document
    .getElementById("link-to-login-from-signup")
    ?.addEventListener("click", (e) => {
      e.preventDefault();
      showLoginScreen();
    });
}

// ---------- FORGOT PASSWORD ----------
function bindForgotEvents() {
  const form = document.getElementById("forgot-form");
  const loginLink = document.getElementById("link-to-login-from-forgot");

  const newForm = form.cloneNode(true);
  form.parentNode.replaceChild(newForm, form);

  newForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAuthErrors();
    const email = newForm.querySelector("#forgot-email").value.trim();
    const btn = newForm.querySelector(".auth-submit-btn");

    if (!email) {
      showAuthError("auth-forgot", "Please enter your email.");
      return;
    }

    if (!isValidEmail(email)) {
      showAuthError("auth-forgot", "Please enter a valid email address.");
      return;
    }

    setButtonLoading(btn, true);
    try {
      await resetPassword(email);
      const successEl = document.querySelector("#auth-forgot .auth-success");
      if (successEl) {
        successEl.textContent = "Password reset email sent! Check your inbox.";
        successEl.style.display = "block";
      }
    } catch (err) {
      showAuthError("auth-forgot", getAuthErrorMessage(err, "reset"));
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document
    .getElementById("link-to-login-from-forgot")
    ?.addEventListener("click", (e) => {
      e.preventDefault();
      showLoginScreen();
    });
}

/**
 * Call this to sign out and return to guest mode.
 */
export async function handleSignOut() {
  try {
    await signOut();
  } catch (e) {
    window.logger?.error("Sign out error:", e.message);
  }
  // Return to guest mode (don't show login screen)
  hideAuthScreens();
  onAuthSuccess?.(null);
}

/**
 * Get user display name for the UI.
 */
export { getDisplayName };
