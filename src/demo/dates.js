// Every date in the demo data is written as "days from today" and turned into
// a real date when the page loads, so the demo looks current in any month.
//
//   daysAgo(3)        → an ISO date-time three days before now
//   daysFromNow(10)   → ten days after now
//   dayString(-3)     → "YYYY-MM-DD" three days ago (local calendar day)

const DAY_MS = 24 * 60 * 60 * 1000;

// Fixed once per page load, so every record agrees on what "now" is.
const PAGE_LOADED_AT = new Date();

export function now() {
  return new Date(PAGE_LOADED_AT.getTime());
}

/**
 * A moment `days` from now (negative = in the past), at the given hour of
 * that day, as an ISO string.
 */
export function daysFromNow(days, hour = 10, minute = 0) {
  const moment = new Date(PAGE_LOADED_AT.getTime() + days * DAY_MS);
  moment.setHours(hour, minute, 0, 0);
  return moment.toISOString();
}

export function daysAgo(days, hour = 10, minute = 0) {
  return daysFromNow(-days, hour, minute);
}

/** The local calendar day `days` from today as "YYYY-MM-DD". */
export function dayString(days) {
  const moment = new Date(PAGE_LOADED_AT.getTime() + days * DAY_MS);
  const year = moment.getFullYear();
  const month = String(moment.getMonth() + 1).padStart(2, '0');
  const day = String(moment.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** "YYYY-MM-DD" of any ISO date-time (its local calendar day). */
export function dayOf(isoString) {
  const moment = new Date(isoString);
  const year = moment.getFullYear();
  const month = String(moment.getMonth() + 1).padStart(2, '0');
  const day = String(moment.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Whole days from now until an ISO date-time, rounded up (negative when past). */
export function daysUntil(isoString) {
  return Math.ceil((new Date(isoString).getTime() - PAGE_LOADED_AT.getTime()) / DAY_MS);
}
