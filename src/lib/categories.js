// Pastel palette. `bg` = soft fill, `fg` = readable accent, `dot` = chart color.
export const CATEGORIES = [
  { key: 'Labour', hi: 'मज़दूरी', icon: 'HardHat', bg: '#ffe4d6', fg: '#c25e33', dot: '#ffb08a' },
  { key: 'Sand & Gravel', hi: 'बालू व गिट्टी', icon: 'Mountain', bg: '#fff1c9', fg: '#a07a12', dot: '#f7d67a' },
  { key: 'Steel / Sariya', hi: 'सरिया', icon: 'Columns3', bg: '#dcedff', fg: '#2f6ea8', dot: '#93c3f2' },
  { key: 'Cement & Bricks', hi: 'सीमेंट व ईंट', icon: 'BrickWall', bg: '#ffdfe8', fg: '#b2466b', dot: '#f6a5bd' },
  { key: 'Plumbing', hi: 'प्लंबिंग', icon: 'Droplets', bg: '#d7f3e6', fg: '#2c8a63', dot: '#8fd8b5' },
  { key: 'Electrical', hi: 'बिजली', icon: 'Zap', bg: '#e9e0ff', fg: '#6b4fc4', dot: '#b9a5f3' },
  { key: 'Paint', hi: 'पेंट', icon: 'PaintRoller', bg: '#f6dcf4', fg: '#9c3f96', dot: '#e2a6dd' },
  { key: 'Wood / Doors', hi: 'लकड़ी / दरवाज़े', icon: 'DoorOpen', bg: '#f1e3d3', fg: '#8a5a2b', dot: '#d9b58e' },
  { key: 'Tiles & Marble', hi: 'टाइल्स व मार्बल', icon: 'Grid3x3', bg: '#d6f1f5', fg: '#2a7f8c', dot: '#8ad2dc' },
  { key: 'Other', hi: 'अन्य', icon: 'Package', bg: '#e8ebf0', fg: '#55607a', dot: '#b5bdcc' },
];

const EXTRA = [
  { bg: '#e2f5d0', fg: '#4f8a1f', dot: '#b4e08a' },
  { bg: '#ffe0d0', fg: '#b4532a', dot: '#ffb796' },
  { bg: '#dfe5ff', fg: '#4458b8', dot: '#a7b4f5' },
];

const byKey = Object.fromEntries(CATEGORIES.map((c) => [c.key.toLowerCase(), c]));

export function getCategory(name) {
  const k = String(name || '').trim().toLowerCase();
  if (byKey[k]) return byKey[k];
  if (!k) return byKey.other;
  // unknown category from the sheet → stable pastel from hash
  let h = 0;
  for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { key: name, hi: name, icon: 'Package', ...EXTRA[h % EXTRA.length] };
}

export function categoryLabel(name, lang) {
  const c = getCategory(name);
  return lang === 'hi' ? c.hi : c.key;
}

export const MODES = [
  { key: 'UPI', hi: 'UPI', bg: '#e9e0ff', fg: '#6b4fc4' },
  { key: 'Cash', hi: 'नकद', bg: '#d7f3e6', fg: '#2c8a63' },
  { key: 'Bank', hi: 'बैंक', bg: '#dcedff', fg: '#2f6ea8' },
  { key: 'Cheque', hi: 'चेक', bg: '#fff1c9', fg: '#a07a12' },
];

export function normalizeMode(m) {
  const s = String(m || '').trim().toLowerCase();
  if (!s) return '';
  if (s === 'नकद' || s.includes('cash') || s === 'nakad') return 'Cash';
  if (s.includes('upi') || s.includes('phonepe') || s.includes('gpay') || s.includes('paytm')) return 'UPI';
  if (s.includes('bank') || s.includes('neft') || s.includes('imps') || s.includes('rtgs')) return 'Bank';
  if (s.includes('cheque') || s.includes('check') || s === 'चेक') return 'Cheque';
  return m;
}

export function getMode(m) {
  const k = normalizeMode(m);
  return MODES.find((x) => x.key === k) || { key: k || '—', hi: k || '—', bg: '#e8ebf0', fg: '#55607a' };
}
