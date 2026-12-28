import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

// Demo build: one self-contained dist/index.html — scripts, styles, fonts and
// images inlined — that opens from disk or any static host. No source maps.

// Version and build date for Help → About and the sign-in footer
// (src/config/buildInfo.js). The commit is left out of the demo.
const packageVersion = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;

// index.html loads two classic scripts from public/ before the app (theme,
// deployment settings). In one file they cannot be separate requests, so their
// text is put inline in place of the <script src> tags.
function inlinePublicScripts() {
  const scripts = ['theme-init.js', 'deployment-config.js'];
  return {
    name: 'inline-public-scripts',
    // Before Vite reads the page's <script> tags.
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        let result = html;
        for (const name of scripts) {
          const code = readFileSync(new URL(`./public/${name}`, import.meta.url), 'utf8');
          result = result.replace(`<script src="/${name}"></script>`, `<script>\n${code}\n</script>`);
        }
        return result;
      }
    }
  };
}

export default defineConfig({
  base: './',
  // The two public scripts are inlined above; nothing else is copied.
  publicDir: false,
  plugins: [react(), inlinePublicScripts(), viteSingleFile()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  define: {
    'import.meta.env.APP_VERSION': JSON.stringify(packageVersion),
    'import.meta.env.BUILD_DATE': JSON.stringify(new Date().toISOString().slice(0, 10)),
    'import.meta.env.BUILD_COMMIT': JSON.stringify('')
  },
  build: {
    sourcemap: false,
    // Everything is inline, so there is nothing to preload (and no fetch() polyfill).
    modulePreload: { polyfill: false },
    // Fonts and the lazy screens all end up inside index.html.
    chunkSizeWarningLimit: 20000
  },
  server: {
    port: 5173
  }
});
