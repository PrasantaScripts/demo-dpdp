// Product facts for Help → About and Settings → About (docs/SCREEN_SPECS.md
// §14, §15). Version, build date and commit come from config/buildInfo.js;
// the support contact from config/deploymentConfig.js.

export const PRODUCT_NAME = 'DPDP Service Desk';
export const PRODUCT_MAKER = 'Humaineeti';
export const DEPLOYMENT_TYPE = 'Self-hosted';
export const DEPLOYMENT_NOTE = 'Runs in your environment. Nothing in this product calls another server.';
export const PRODUCT_LICENCE = 'Proprietary software © Humaineeti. All rights reserved. Licensed to each organization for its own white-labelled deployment, on the organization\'s own servers and database.';

/**
 * Open-source acknowledgements: the main packages bundled into the web app
 * and their licences (versions as installed when this list was written).
 * Update it when a dependency is added or removed in web/package.json.
 * An empty `version` means the code is copied in, not installed.
 * @type {{ name: string, version: string, licence: string }[]}
 */
export const OPEN_SOURCE_PACKAGES = [
  { name: 'React and React DOM', version: '18.3', licence: 'MIT' },
  { name: 'React Router', version: '6.30', licence: 'MIT' },
  { name: 'Redux Toolkit and React Redux', version: '2.12 / 9.3', licence: 'MIT' },
  { name: 'Axios', version: '1.19', licence: 'MIT' },
  { name: 'Radix UI primitives', version: '1.x', licence: 'MIT' },
  { name: 'shadcn/ui (component source)', version: '', licence: 'MIT' },
  { name: 'cmdk', version: '1.1', licence: 'MIT' },
  { name: 'Sonner', version: '2.0', licence: 'MIT' },
  { name: 'TanStack Table and Virtual', version: '8.21 / 3.14', licence: 'MIT' },
  { name: 'React Flow (@xyflow/react)', version: '12.12', licence: 'MIT' },
  { name: 'react-resizable-panels', version: '2.1', licence: 'MIT' },
  { name: 'React DayPicker', version: '8.10', licence: 'MIT' },
  { name: 'date-fns', version: '3.6', licence: 'MIT' },
  { name: 'Lucide icons', version: '0.454', licence: 'ISC' },
  { name: 'Tailwind CSS', version: '3.4', licence: 'MIT' },
  { name: 'class-variance-authority', version: '0.7', licence: 'Apache-2.0' },
  { name: 'clsx and tailwind-merge', version: '2.1 / 2.6', licence: 'MIT' },
  { name: 'IBM Plex Sans, Mono and Sans Devanagari (Fontsource)', version: '5.3', licence: 'OFL-1.1' },
  { name: 'Noto Sans Bengali (Fontsource)', version: '5.3', licence: 'OFL-1.1' },
  { name: 'Vite', version: '5.4', licence: 'MIT' }
];
