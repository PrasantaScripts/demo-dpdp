// Small DOM helpers for the widget: elements, icons, and the host page's
// container for an embedded form.

export function el(tag, attributes = {}, children = []) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue;
    if (name === 'className') node.className = value;
    else if (name === 'text') node.textContent = value;
    else if (name.startsWith('on')) node.addEventListener(name.slice(2).toLowerCase(), value);
    else node.setAttribute(name, value === true ? '' : value);
  }
  for (const child of children) if (child) node.appendChild(child);
  return node;
}

// 16px line icons, drawn with the text colour (stroke: currentColor).
const ICON_PATHS = {
  close: 'M4 4l8 8M12 4l-8 8',
  chevron: 'M5.5 6.5L8 9l2.5-2.5',
  check: 'M3.5 8.5l3 3 6-6.5',
  alert: 'M8 4.5v4.25M8 11.25v.25M8 1.75l6.5 12H1.5z',
  info: 'M8 7.25v4M8 4.75v.25M8 1.75a6.25 6.25 0 1 0 0 12.5A6.25 6.25 0 0 0 8 1.75z'
};

export function icon(name, className = 'icon') {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', className);
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICON_PATHS[name]);
  svg.appendChild(path);
  return svg;
}

export function logoUrl(screen) {
  const url = screen.branding?.logo_url;
  return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : null;
}

export function resolveContainer(container) {
  if (!container) return null;
  if (typeof container === 'string') return document.querySelector(container);
  return container.nodeType === 1 ? container : null;
}

// What Tab can reach inside the widget, in order.
export function focusableIn(root) {
  const selector = 'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
  return [...root.querySelectorAll(selector)];
}
