// Web storage must be jsdom's, whatever the Node version.
//
// Node 25 and newer ship their own localStorage, sessionStorage and Storage.
// Vitest copies a browser global from jsdom only when Node does not already
// have one with that name, so on new Node the tests would get Node's storage:
// without a --localstorage-file it is undefined, and every test that touches
// localStorage fails with "Cannot read properties of undefined". Pointing
// the three names at jsdom's window fixes that. On Node 20–24 they are
// jsdom's already, so this changes nothing there.
//
// Storage is included because tests fake "storage is blocked" by spying on
// Storage.prototype: that must be the class jsdom's localStorage is made from.
const jsdomWindow = globalThis.jsdom?.window;
if (jsdomWindow) {
  for (const storageName of ['localStorage', 'sessionStorage', 'Storage']) {
    Object.defineProperty(globalThis, storageName, {
      value: jsdomWindow[storageName],
      configurable: true,
      writable: true
    });
  }
}

// Browser APIs jsdom does not have, which Radix primitives (menus, dialogs,
// popovers, scroll areas) and the theme provider use.

if (typeof window.matchMedia !== 'function') {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() { return false; }
  });
}

if (typeof window.ResizeObserver !== 'function') {
  window.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
}

if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

if (typeof window.IntersectionObserver !== 'function') {
  window.IntersectionObserver = class IntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() { return []; }
  };
}
