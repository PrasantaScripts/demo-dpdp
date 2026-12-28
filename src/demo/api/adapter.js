// The axios adapter that answers every API call in the browser. No request
// ever leaves the page. Installed once, in src/api/client.js.
import { AxiosError } from 'axios';
import { RESPONSE_DELAY_MS } from '../config.js';
import { findRoute, fail } from './router.js';
import './handlers/index.js';

const API_PREFIX = '/api/v1';

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function randomDelay() {
  const { min, max } = RESPONSE_DELAY_MS;
  return min + Math.round(Math.random() * (max - min));
}

/** '/api/v1/ui/monitor?x=1' or '/ui/monitor' → { path: '/ui/monitor', query: { x: '1' } } */
function splitUrl(url) {
  let path = String(url || '');
  if (path.startsWith(API_PREFIX)) path = path.slice(API_PREFIX.length);
  const query = {};
  const questionMark = path.indexOf('?');
  if (questionMark >= 0) {
    const search = new URLSearchParams(path.slice(questionMark + 1));
    for (const [key, value] of search) query[key] = value;
    path = path.slice(0, questionMark);
  }
  return { path, query };
}

function parseBody(data) {
  if (data === undefined || data === null || data === '') return {};
  if (typeof data !== 'string') return data;
  try {
    return JSON.parse(data);
  } catch {
    return {};
  }
}

function buildResponse(config, result) {
  return {
    data: result.body,
    status: result.status,
    statusText: String(result.status),
    headers: result.headers || { 'content-type': 'application/json' },
    config,
    request: {}
  };
}

export async function demoAdapter(config) {
  await wait(randomDelay());

  const method = String(config.method || 'get').toUpperCase();
  const { path, query } = splitUrl(config.url);
  const params = { ...query, ...(config.params || {}) };
  const body = parseBody(config.data);

  const match = findRoute(method, path);
  let result;
  if (!match) {
    // A gap in the demo: easy to spot in the console, quiet on screen.
    console.error(`[demo] No mock for ${method} ${path} — add one in src/demo/api/handlers/.`);
    result = fail(404, 'NOT_FOUND', 'This action is not part of the demo.');
  } else {
    try {
      result = await match.handler({ params: match.params, query: params, body });
    } catch (error) {
      console.error(`[demo] Mock for ${method} ${match.path} failed:`, error);
      result = fail(500, 'INTERNAL', 'Something went wrong in the demo data.');
    }
  }

  const response = buildResponse(config, result);
  if (result.status >= 400) {
    const code = result.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST;
    throw new AxiosError(`Request failed with status code ${result.status}`, code, config, response.request, response);
  }
  return response;
}
