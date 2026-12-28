// Version, build date and commit, injected at build time by vite.config.js
// (`define` replaces each `import.meta.env.APP_VERSION`-style expression with
// its value, so they must be written out in full here). Shown in Help → About
// and the sign-in footer. Outside a build (tests) they are undefined and the
// defaults apply.

function readString(value) {
  return typeof value === 'string' && value !== '' ? value : null;
}

export const BUILD_INFO = Object.freeze({
  version: readString(import.meta.env.APP_VERSION) || 'dev',
  buildDate: readString(import.meta.env.BUILD_DATE),
  commit: readString(import.meta.env.BUILD_COMMIT)
});

/** "v0.1.0 · build 2026-11-27 · 1a2b3c4" (the parts that are known). */
export function buildLabel() {
  const parts = [`v${BUILD_INFO.version}`];
  if (BUILD_INFO.buildDate) parts.push(`build ${BUILD_INFO.buildDate}`);
  if (BUILD_INFO.commit) parts.push(BUILD_INFO.commit);
  return parts.join(' · ');
}
