// Paper sizes in millimetres, portrait (width, height).
// The chart picks portrait or landscape on its own unless the document says which.

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4' },
  a3: { w: 297, h: 420, label: 'A3' },
  a2: { w: 420, h: 594, label: 'A2' },
  '24x36': { w: 609.6, h: 914.4, label: '24 × 36 in' },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a3';
export const ORIENTATIONS = ['auto', 'portrait', 'landscape'];
