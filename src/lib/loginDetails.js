// The message an admin copies and sends to a user after adding them or
// resetting their password (Settings → Users & roles → "Copy login details").
//
// kind: 'new' — a user was just added; 'reset' — their password was reset.
// mustChange: whether they will be asked to choose their own password at
// sign-in (the admin's "set their own password" checkbox).
export function buildLoginDetails({ kind, email, password, signInUrl, mustChange }) {
  const firstLine = kind === 'reset'
    ? 'Your password for DPDP Service Desk has been reset.'
    : 'You have been added to DPDP Service Desk.';
  return [
    firstLine,
    `Sign in:   ${signInUrl}`,
    `User ID:   ${email}`,
    `Password:  ${password}`,
    mustChange
      ? 'You will be asked to choose your own password when you sign in.'
      : 'You can change your password any time in My profile (click your name, top right).'
  ].join('\n');
}

// Where people sign in to this app (the address the admin is using now).
export function signInUrl() {
  return `${window.location.origin}/login`;
}
