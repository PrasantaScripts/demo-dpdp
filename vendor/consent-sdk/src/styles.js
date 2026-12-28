// The widget's base rules, inside its shadow root: the host page's CSS cannot
// reach in and ours cannot leak out. Every value that decides how the screen
// looks is a CSS variable set from the design document (§3.10); the values
// here are only the fallback, and the design's own `css` is appended after.
//
// The look (2026-11-29, docs/redesign-notes/consent-experience.md): a calm
// card in the customer's colours — brand and title in the header, each
// purpose a bordered row with its switch, the notice and the rights line as
// fine print — closing on the balanced choice: two equal halves of one bar.
// The rules live in three files: the frame (styleShell.js), the parts
// (styleParts.js) and the placements and adaptations (styleLayouts.js).

import { SHELL_CSS } from './styleShell.js';
import { PARTS_CSS } from './styleParts.js';
import { LAYOUT_CSS } from './styleLayouts.js';
import { DIALOG_CSS } from './styleDialog.js';
import { BANNER_CSS } from './styleBanner.js';

export { SHEET_CSS } from './styleLayouts.js';

export const WIDGET_CSS = `${SHELL_CSS}${PARTS_CSS}${DIALOG_CSS}${BANNER_CSS}${LAYOUT_CSS}`;
