// A small route table for the mocked API. Each handler gets the path
// parameters, the query and the parsed body, and returns one of the
// response helpers below.

const routes = [];

/**
 * Registers a handler.
 * @param {'GET'|'POST'|'PATCH'|'PUT'|'DELETE'} method
 * @param {string} path  e.g. '/dsars/:id/transition' (relative to /api/v1)
 * @param {(request: { params: object, query: object, body: any }) => object} handler
 */
export function route(method, path, handler) {
  const keys = [];
  const pattern = path.replace(/:([a-zA-Z_]+)/g, (match, key) => {
    keys.push(key);
    return '([^/]+)';
  });
  routes.push({ method, path, regex: new RegExp(`^${pattern}$`), keys, handler });
}

/** The handler for a request and its path parameters, or null. */
export function findRoute(method, path) {
  for (const candidate of routes) {
    if (candidate.method !== method) continue;
    const match = candidate.regex.exec(path);
    if (!match) continue;
    const params = {};
    for (let index = 0; index < candidate.keys.length; index += 1) {
      params[candidate.keys[index]] = decodeURIComponent(match[index + 1]);
    }
    return { handler: candidate.handler, params, path: candidate.path };
  }
  return null;
}

/** Every registered route, as "METHOD /path" (used by tests). */
export function listRoutes() {
  return routes.map((candidate) => `${candidate.method} ${candidate.path}`);
}

// --- Responses --------------------------------------------------------------

/** 200 with the usual `{ data }` envelope (plus any extra top-level fields). */
export function ok(data, extra = {}) {
  return { status: 200, body: { data, ...extra } };
}

export function created(data) {
  return { status: 201, body: { data } };
}

export function noContent() {
  return { status: 204, body: '' };
}

/** An error in the API's error envelope. */
export function fail(status, code, message, details) {
  const error = { code, message };
  if (details) error.details = details;
  return { status, body: { error } };
}

export function notFound(what) {
  return fail(404, 'NOT_FOUND', `${what} not found`);
}

/** A file download: the body is a Blob, the name travels in content-disposition. */
export function file(blob, filename) {
  return {
    status: 200,
    body: blob,
    headers: { 'content-type': blob.type, 'content-disposition': `attachment; filename="${filename}"` }
  };
}
