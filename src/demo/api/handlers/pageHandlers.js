// GET /ui/* — one read per page, built from the in-memory records.
import { route, ok } from '../router.js';
import { applicationIdOf } from '../../pages/shared.js';
import { buildMonitorPage } from '../../pages/monitorPage.js';
import { buildVendorsPage } from '../../pages/vendorsPage.js';
import {
  buildShell, buildDsarPage, buildRcaPage, buildRopaPage, buildClausesPage, buildNoticesPage, buildConsentPage
} from '../../pages/otherPages.js';

route('GET', '/ui/shell', ({ query }) => ok(buildShell(applicationIdOf(query))));
route('GET', '/ui/monitor', ({ query }) => ok(buildMonitorPage(applicationIdOf(query))));
route('GET', '/ui/dsar', ({ query }) => ok(buildDsarPage(applicationIdOf(query))));
route('GET', '/ui/consent', () => ok(buildConsentPage()));
route('GET', '/ui/vendors', ({ query }) => ok(buildVendorsPage(applicationIdOf(query))));
route('GET', '/ui/notices', ({ query }) => ok(buildNoticesPage(applicationIdOf(query))));
route('GET', '/ui/clauses', () => ok(buildClausesPage()));
route('GET', '/ui/ropa', ({ query }) => ok(buildRopaPage(applicationIdOf(query))));
route('GET', '/ui/rca', ({ query }) => ok(buildRcaPage(applicationIdOf(query))));
