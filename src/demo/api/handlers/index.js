// Registers every mocked endpoint. Order matters only where two paths could
// match the same URL: the more specific one is registered first in its file.
import './accountHandlers.js';
import './pageHandlers.js';
import './consentHandlers.js';
import './policyHandlers.js';
import './noticeHandlers.js';
import './workHandlers.js';
import './settingsHandlers.js';
