// Error wording (docs/DESIGN.md §11, review finding R-12): an error says what
// happened and what to do next, without apologising. Server messages are
// shown as they are; these are the fallbacks when the server sends none.

/** The next step under a load error, beside its Retry button. */
export const LOAD_ERROR_HINT = 'If it keeps failing, contact your administrator.';

/**
 * "Couldn't archive Checkout consent. Check your connection and try again; if
 * it keeps failing, contact your administrator."
 *
 * @param {string} action  verb and object, e.g. "publish Sign-up consent"
 */
export function actionFailed(action) {
  return `Couldn't ${action}. Check your connection and try again; if it keeps failing, contact your administrator.`;
}

/** The title of a screen's load error: "Couldn't load Root cause". */
export function loadFailedTitle(what) {
  return `Couldn't load ${what}`;
}

/** The message the server gave for a failed request, with field details when sent. */
export function serverErrorText(error, fallback) {
  const body = error?.response?.data?.error;
  if (!body) return fallback;
  if (body.details?.length) return body.details.map((detail) => detail.message || detail).join(', ');
  return body.message || fallback;
}

/** The server message alone (no details), or the fallback. */
export function serverMessage(error, fallback) {
  return error?.response?.data?.error?.message || fallback;
}
