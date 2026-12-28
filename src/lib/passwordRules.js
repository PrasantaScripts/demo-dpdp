// The password rules, shown in the browser so people see them while typing.
// Mirrors server/src/services/passwords.js validatePassword: at least
// MIN_PASSWORD_LENGTH characters and at least one digit. The server checks
// again and has the final say.
export const MIN_PASSWORD_LENGTH = 10;

export function meetsLength(password) {
  return password.length >= MIN_PASSWORD_LENGTH;
}

export function hasDigit(password) {
  return /\d/.test(password);
}

export function passwordAllowed(password) {
  return meetsLength(password) && hasDigit(password);
}

// Letters and digits that cannot be mistaken for each other when read out or
// retyped (no 0/O, 1/l/I).
const LOWER = 'abcdefghijkmnpqrstuvwxyz';
const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const ALL = LOWER + UPPER + DIGITS;

function randomIndex(max) {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] % max;
}

// A strong first password for a new user: 12 characters with at least one
// lower-case letter, one capital and one digit, in random order.
export function generatePassword(length = 12) {
  const characters = [
    LOWER[randomIndex(LOWER.length)],
    UPPER[randomIndex(UPPER.length)],
    DIGITS[randomIndex(DIGITS.length)]
  ];
  while (characters.length < length) characters.push(ALL[randomIndex(ALL.length)]);
  // Shuffle so the guaranteed characters are not always first.
  for (let i = characters.length - 1; i > 0; i -= 1) {
    const j = randomIndex(i + 1);
    [characters[i], characters[j]] = [characters[j], characters[i]];
  }
  return characters.join('');
}
