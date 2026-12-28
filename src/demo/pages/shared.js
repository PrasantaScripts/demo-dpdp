// Small calculations several pages share. Every figure a page shows comes
// from here or from the records themselves, never from a typed-in number.
import { lintNotice, blockingProblems } from '@/lib/noticeLint.js';
import { normalizePurposeKey } from '@/lib/purposeKey.js';
import { db } from '../db.js';
import { CHECK_REGISTER } from '../data/analysis.js';
import { CLOSED_TRIAGE } from '../data/findings.js';

/** The application a request is about: the one asked for, else the first one. */
export function applicationIdOf(params) {
  const asked = params?.application_id;
  if (asked && db.applications.some((application) => application.id === asked)) return asked;
  return db.applications[0].id;
}

export function applicationNameOf(applicationId) {
  const application = db.applications.find((candidate) => candidate.id === applicationId);
  return application ? application.name : '';
}

export function findingsOf(applicationId) {
  return db.findings.filter((finding) => finding.application_id === applicationId);
}

/** Findings whose incident is not resolved or dismissed. */
export function openFindingsOf(applicationId) {
  const open = [];
  for (const finding of findingsOf(applicationId)) {
    if (!CLOSED_TRIAGE.includes(finding.triage.status)) open.push(finding);
  }
  return open;
}

export function activitiesOf(applicationId) {
  return db.activities.filter((activity) => activity.application_id === applicationId);
}

export function activityName(activityId) {
  const activity = db.activities.find((candidate) => candidate.activity_id === activityId);
  return activity ? activity.activity : '';
}

export function purposesOf(applicationId) {
  return db.purposes.filter((purpose) => purpose.application_id === applicationId);
}

export function noticesOf(applicationId) {
  return db.notices.filter((notice) => notice.application_id === applicationId);
}

export function vendorsOf(applicationId) {
  return db.vendors.filter((vendor) => vendor.application_id === applicationId && vendor.contract_status !== 'archived');
}

/**
 * The automated checks of the current run: each open violation is one
 * failed check, `review` checks could not be observed, the rest pass.
 * The compliance score is the share of checks that pass.
 */
export function checksOf(applicationId) {
  const register = CHECK_REGISTER[applicationId];
  const openFindings = openFindingsOf(applicationId);
  const fail = openFindings.length;
  const pass = register.total - register.review - fail;
  let high = 0;
  for (const finding of openFindings) {
    if (finding.severity === 'high' || finding.severity === 'critical') high += 1;
  }
  return {
    total: register.total,
    review: register.review,
    fail,
    pass,
    high,
    score: Math.round((100 * pass) / register.total)
  };
}

/** The purpose a notice is written for (matched as the app matches them). */
export function purposeOfNotice(notice) {
  const wanted = normalizePurposeKey(notice.purpose_key);
  return db.purposes.find((purpose) => purpose.application_id === notice.application_id
    && normalizePurposeKey(purpose.key) === wanted) || null;
}

/** The app's own notice checks for one notice. */
export function noticeCheckResults(notice) {
  const purpose = purposeOfNotice(notice);
  const lintPurpose = purpose
    ? { title: purpose.title, pii: purpose.pii_types, retention: purpose.retention_text }
    : null;
  return lintNotice(notice, lintPurpose);
}

export function noticeBlockers(notice) {
  return blockingProblems(noticeCheckResults(notice));
}

/** Purposes of an application that have no notice at all yet. */
export function purposesWithoutNotice(applicationId) {
  const keysWithNotice = new Set();
  for (const notice of noticesOf(applicationId)) keysWithNotice.add(normalizePurposeKey(notice.purpose_key));
  const missing = [];
  for (const purpose of purposesOf(applicationId)) {
    // A legitimate use asks for no consent, so it needs no consent notice.
    if (purpose.status === 'retired' || purpose.lawful_basis === 'legitimate_use') continue;
    if (!keysWithNotice.has(normalizePurposeKey(purpose.key))) missing.push(purpose);
  }
  return missing;
}

/** Days from today's calendar day to the calendar day of an ISO date (negative = past). */
export function calendarDaysUntil(isoString) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(isoString);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

/** "YYYY-MM-DD" of an ISO date-time, in local time. */
export function isoDay(isoString) {
  if (!isoString) return '';
  const moment = new Date(isoString);
  const month = String(moment.getMonth() + 1).padStart(2, '0');
  const day = String(moment.getDate()).padStart(2, '0');
  return `${moment.getFullYear()}-${month}-${day}`;
}

export function countBy(items, predicate) {
  let count = 0;
  for (const item of items) {
    if (predicate(item)) count += 1;
  }
  return count;
}
