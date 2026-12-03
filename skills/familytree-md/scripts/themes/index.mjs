// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.
// A theme styles the SVG with CSS classes (every rule starts with .theme-<id>)
// and supplies a few shapes: the person box, the page frame, the fan colours.

import heirloom from './heirloom.mjs';
import minimal from './minimal.mjs';
import botanical from './botanical.mjs';
import folk from './folk.mjs';
import branches from './branches.mjs';

export const THEMES = Object.fromEntries([heirloom, minimal, botanical, folk, branches].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'heirloom';
