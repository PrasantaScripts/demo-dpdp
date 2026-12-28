// DSAR desk, Vendor desk and Root cause actions.
import { route, ok, created, noContent, fail, notFound, file } from '../router.js';
import { db, newId } from '../../db.js';
import { DEMO_USER } from '../../data/company.js';
import { CONTRACT_CLAUSES } from '../../data/vendors.js';
import { ANSWER_WINDOW_DAYS } from '../../data/requests.js';
import { allowedTransitions, incidentRow } from '../../pages/otherPages.js';
import { applicationIdOf, applicationNameOf } from '../../pages/shared.js';
import { recordAudit } from '../auditLog.js';
import { violationsCsv, violationsPdf } from '../exportFiles.js';

// --- DSAR desk ------------------------------------------------------------------

// The step on the desk's rail that each status stands at.
const STEP_OF_STATUS = { new: 1, in_progress: 3, overdue: 3, responded: 4, rejected: 4 };

function publicRequest(request) {
  return {
    id: request.record_id,
    application_id: request.application_id,
    code: request.code,
    principal_name: request.principal_name,
    principal_email: request.principal_email,
    type: request.type,
    language: request.language,
    source: request.source,
    channel_label: request.channel_label,
    audio_key: request.audio_key,
    transcription: request.transcription,
    note: request.note,
    purposes: [...request.purposes],
    received_on: request.received_on,
    due_on: request.due_on,
    status: request.status,
    step: request.step,
    response_draft: request.response_draft,
    responded_at: request.responded_at,
    responded_by: request.responded_at ? DEMO_USER.id : null,
    retention_until: null
  };
}

function transitionRequest(request, to) {
  if (!allowedTransitions(request.status).includes(to)) {
    return { error: { code: 'STATE_TRANSITION_INVALID', message: `Illegal transition ${request.status} → ${to}` } };
  }
  const before = request.status;
  request.status = to;
  request.step = STEP_OF_STATUS[to];
  request.updated_at = new Date().toISOString();
  if (to === 'responded') request.responded_at = request.updated_at;
  recordAudit('dsar.status_changed', 'dsar_requests', request.code, { status: before }, { status: to });
  return { record: publicRequest(request) };
}

route('POST', '/dsars', ({ body }) => {
  const number = db.nextNumber.dsar;
  db.nextNumber.dsar += 1;
  const now = new Date();
  const due = new Date(now.getTime() + ANSWER_WINDOW_DAYS * 24 * 60 * 60 * 1000);
  const request = {
    record_id: newId('dsar'),
    code: `DSAR-2026-${number}`,
    application_id: body.application_id || db.applications[0].id,
    principal_name: String(body.principal_name || '').trim(),
    principal_email: body.principal_email ? `${String(body.principal_email).slice(0, 2)}•••@${String(body.principal_email).split('@')[1] || 'example.com'}` : null,
    type: body.type || 'Access',
    language: body.language || 'en',
    source: body.source || 'admin',
    channel_label: body.channel_label || '',
    audio_key: null,
    transcription: null,
    note: body.note || '',
    purposes: [...(body.purposes || [])],
    received_on: now.toISOString(),
    due_on: due.toISOString(),
    status: 'new',
    step: 1,
    response_draft: null,
    responded_at: null,
    updated_at: now.toISOString()
  };
  if (!request.principal_name) {
    return fail(400, 'VALIDATION_ERROR', 'Check the form', [{ field: 'principal_name', message: 'Enter the name of the person asking' }]);
  }
  db.requests.push(request);
  recordAudit('dsar.created', 'dsar_requests', request.code, null, { type: request.type, source: request.source });
  return created(publicRequest(request));
});

function requestById(id) {
  return db.requests.find((request) => request.record_id === id) || null;
}

route('POST', '/dsars/bulk/transition', ({ body }) => {
  const results = [];
  for (const id of body.ids || []) {
    const request = requestById(id);
    if (!request) {
      results.push({ id, ok: false, error: { code: 'NOT_FOUND', message: 'Request not found' } });
      continue;
    }
    const outcome = transitionRequest(request, body.to);
    if (outcome.error) results.push({ id, ok: false, error: outcome.error });
    else results.push({ id, ok: true, record: outcome.record });
  }
  const succeeded = results.filter((result) => result.ok).length;
  return ok({ results, succeeded, failed: results.length - succeeded });
});

route('POST', '/dsars/:id/transition', ({ params, body }) => {
  const request = requestById(params.id);
  if (!request) return notFound('Request');
  if (body.to === 'overdue') return fail(409, 'STATE_TRANSITION_INVALID', 'Only the system marks a request overdue');
  const outcome = transitionRequest(request, body.to);
  if (outcome.error) return fail(409, outcome.error.code, outcome.error.message);
  return ok(outcome.record);
});

route('POST', '/dsars/:id/respond', ({ params, body }) => {
  const request = requestById(params.id);
  if (!request) return notFound('Request');
  if (request.status === 'rejected') return fail(409, 'STATE_TRANSITION_INVALID', 'A rejected request cannot be answered');
  if (request.status !== 'responded') {
    const before = request.status;
    request.response_draft = body.response_text || request.response_draft;
    request.status = 'responded';
    request.step = 4;
    request.responded_at = new Date().toISOString();
    request.updated_at = request.responded_at;
    recordAudit('dsar.status_changed', 'dsar_requests', request.code, { status: before }, { status: 'responded' });
  }
  return ok(publicRequest(request));
});

// --- Vendor desk ------------------------------------------------------------------

function publicVendor(vendor) {
  return {
    id: vendor.record_id,
    application_id: vendor.application_id,
    code: vendor.code,
    name: vendor.name,
    role: vendor.category,
    jurisdiction: vendor.country,
    cross_border: vendor.cross_border,
    contract_status: vendor.contract_status,
    signed_on: vendor.signed_on,
    expires_on: vendor.expires_on,
    owner: vendor.owner,
    pii_shared: [...vendor.pii],
    activities: [...vendor.activities],
    checklist: { ...vendor.checklist },
    note: vendor.headline
  };
}

route('POST', '/vendors', ({ body }) => {
  const number = db.nextNumber.vendor;
  db.nextNumber.vendor += 1;
  const checklist = {};
  for (const clause of CONTRACT_CLAUSES) checklist[clause.key] = false;
  const vendor = {
    code: `VND-${String(number).padStart(3, '0')}`,
    record_id: newId('vendor'),
    source: 'manual',
    analysis_ref: null,
    application_id: body.application_id || db.applications[0].id,
    name: String(body.name || '').trim(),
    category: body.role || '',
    country: body.jurisdiction || '',
    cross_border: body.cross_border === true,
    contract_status: 'missing',
    signed_on: null,
    expires_on: null,
    owner: body.owner || '',
    pii: [...(body.pii_shared || [])],
    activities: [...(body.activities || [])],
    checklist,
    headline: body.note || '',
    warning: null
  };
  if (!vendor.name) return fail(400, 'VALIDATION_ERROR', 'Check the form', [{ field: 'name', message: 'Enter the vendor name' }]);
  db.vendors.push(vendor);
  return created(publicVendor(vendor));
});

// Activation needs every contract clause in place (the cross-border one only
// for vendors outside India), as the real desk does.
route('POST', '/vendors/:id/activate', ({ params }) => {
  const vendor = db.vendors.find((candidate) => candidate.record_id === params.id);
  if (!vendor) return notFound('Vendor');
  const missing = [];
  for (const clause of CONTRACT_CLAUSES) {
    if (clause.key === 'xborder' && !vendor.cross_border) continue;
    if (!vendor.checklist[clause.key]) missing.push({ field: clause.key, message: `${clause.text} (${clause.ref}) not marked complete` });
  }
  if (missing.length > 0) return fail(409, 'STATE_TRANSITION_INVALID', 'Activation blocked', missing);
  vendor.contract_status = 'active';
  const now = Date.now();
  if (!vendor.signed_on) vendor.signed_on = new Date(now).toISOString();
  if (!vendor.expires_on) vendor.expires_on = new Date(now + 365 * 24 * 60 * 60 * 1000).toISOString();
  vendor.headline = '';
  return ok(publicVendor(vendor));
});

// --- Root cause: triage ---------------------------------------------------------

function findingByRef(ref) {
  return db.findings.find((finding) => finding.incident_ref === ref) || null;
}

function setTriage(finding, status, note) {
  const before = finding.triage.status;
  finding.triage = {
    status,
    note: note === undefined ? finding.triage.note : (note === '' ? null : note),
    updated_at: new Date().toISOString(),
    updated_by: DEMO_USER.id,
    updated_by_name: DEMO_USER.name
  };
  recordAudit('incident.triaged', 'incidents', finding.incident_id, { status: before }, { status });
  return {
    ref: finding.incident_ref,
    application_id: finding.application_id,
    status: finding.triage.status,
    note: finding.triage.note,
    updated_at: finding.triage.updated_at,
    updated_by: finding.triage.updated_by,
    updated_by_name: finding.triage.updated_by_name
  };
}

route('POST', '/incidents/bulk/triage', ({ body }) => {
  const results = [];
  for (const ref of body.refs || []) {
    const finding = findingByRef(ref);
    if (!finding) results.push({ id: ref, ok: false, error: { code: 'NOT_FOUND', message: 'Not in the current analysis run' } });
    else results.push({ id: ref, ok: true, record: setTriage(finding, body.status, body.note) });
  }
  const succeeded = results.filter((result) => result.ok).length;
  return ok({ results, succeeded, failed: results.length - succeeded });
});

route('PUT', '/incidents/:ref/triage', ({ params, body }) => {
  const finding = findingByRef(params.ref);
  if (!finding) return notFound('Incident');
  return ok(setTriage(finding, body.status, body.note));
});

// --- Root cause: evidence attachments --------------------------------------------

function attachmentsOf(ref) {
  return db.attachments.filter((attachment) => attachment.ref === ref);
}

route('GET', '/incidents/:ref/attachments', ({ params }) => {
  const attachments = attachmentsOf(params.ref).slice().reverse();
  return ok(attachments.map(({ content_base64, ...rest }) => rest));
});

route('POST', '/incidents/:ref/attachments', ({ params, body }) => {
  const finding = findingByRef(params.ref);
  if (!finding) return notFound('Incident');
  const isFile = body.kind === 'file';
  const attachment = {
    id: newId('attachment'),
    ref: params.ref,
    application_id: finding.application_id,
    kind: isFile ? 'file' : 'link',
    doc_type: body.doc_type || 'evidence',
    title: body.title || (isFile ? body.filename : 'Link'),
    note: body.note || null,
    url: isFile ? null : body.url,
    filename: isFile ? body.filename : null,
    mime: isFile ? body.mime : null,
    size_bytes: isFile ? Math.round(String(body.content_base64 || '').length * 0.75) : null,
    uploaded_by: DEMO_USER.id,
    uploaded_by_name: DEMO_USER.name,
    created_at: new Date().toISOString(),
    // Kept only in memory, so "Download" gives back the same file.
    content_base64: isFile ? body.content_base64 : null
  };
  db.attachments.push(attachment);
  recordAudit('incident.attachment_added', 'incidents', finding.incident_id, null, { title: attachment.title });
  const { content_base64, ...publicAttachment } = attachment;
  return created(publicAttachment);
});

route('DELETE', '/incidents/:ref/attachments/:id', ({ params }) => {
  db.attachments = db.attachments.filter((attachment) => attachment.id !== params.id);
  return noContent();
});

function base64ToBytes(base64) {
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

route('GET', '/incidents/:ref/attachments/:id/download', ({ params }) => {
  const attachment = db.attachments.find((candidate) => candidate.id === params.id);
  if (!attachment) return notFound('Attachment');
  if (attachment.kind === 'link') return fail(409, 'CONFLICT', 'A link has no file to download');
  const blob = new Blob([base64ToBytes(attachment.content_base64)], { type: attachment.mime || 'application/octet-stream' });
  return file(blob, attachment.filename);
});

// --- Root cause: violations export -------------------------------------------------

function splitList(value) {
  if (!value) return null;
  return String(value).split(',').map((item) => item.trim()).filter(Boolean);
}

route('GET', '/incidents/export', ({ query }) => {
  const applicationId = applicationIdOf(query);
  const kinds = splitList(query.kind);
  const severities = splitList(query.severity);
  const triages = splitList(query.triage);
  const rows = [];
  for (const finding of db.findings) {
    if (finding.application_id !== applicationId) continue;
    if (kinds && !kinds.includes(finding.kind)) continue;
    if (severities && !severities.includes(finding.severity)) continue;
    if (triages && !triages.includes(finding.triage.status)) continue;
    rows.push(incidentRow(finding));
  }
  const appName = applicationNameOf(applicationId);
  const day = new Date().toISOString().slice(0, 10);
  const baseName = `violations-${appName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${day}`;
  // The demo writes a CSV in place of a spreadsheet; it opens in Excel.
  if (query.format === 'pdf') return file(violationsPdf(rows, appName), `${baseName}.pdf`);
  return file(violationsCsv(rows), `${baseName}.csv`);
});
