// Entry for the <script> build (dist/consent-sdk.min.js): exposes the SDK as
// window.DpdpConsent, exactly as PDF Flow B uses it.
import { DpdpConsent } from './index.js';

window.DpdpConsent = DpdpConsent;
