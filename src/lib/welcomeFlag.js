// The once-per-sign-in welcome flag (docs/ARCHITECTURE.md §11).
//
// LoginPage sets it right after its successful navigate('/'); AppShell
// consumes it once to decide whether to show WelcomeMoment. A page refresh
// restores the session from the cookie without passing through the login
// form, so it never sets the flag and never shows the welcome.
// Storage can be unavailable (private mode, blocked site data): then the
// welcome is simply skipped.

export const WELCOME_FLAG_KEY = 'dpdp.welcome';
const PENDING = 'pending';

/** Ask for the welcome moment on the next AppShell mount in this tab. */
export function markWelcomePending() {
  try {
    window.sessionStorage.setItem(WELCOME_FLAG_KEY, PENDING);
  } catch {
    // No session storage: the welcome is skipped, sign-in is unaffected.
  }
}

/** True once if the welcome is pending, and clears it so it never shows twice. */
export function consumeWelcomePending() {
  try {
    const value = window.sessionStorage.getItem(WELCOME_FLAG_KEY);
    if (value !== PENDING) return false;
    window.sessionStorage.removeItem(WELCOME_FLAG_KEY);
    return true;
  } catch {
    return false;
  }
}
