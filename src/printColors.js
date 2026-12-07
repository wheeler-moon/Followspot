// The colors of act header rows on this show's prints (Print → Page Setup → Act Headers).
// Stored on the show as JSON in shows.print_colors: { actBar, actText } as #rrggbb. Null = the usual light grey and black.
const DEFAULT_PRINT_COLORS = { actBar: '#ebebeb', actText: '#000000' };
const isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

function printColors(json) {
  let saved = {};
  try { saved = (typeof json === 'string' ? JSON.parse(json) : json) || {}; } catch (e) {}
  return Object.fromEntries(Object.entries(DEFAULT_PRINT_COLORS).map(([k, d]) => [k, isHex(saved[k]) ? saved[k].toLowerCase() : d]));
}
const isDefaultPrintColors = (c) => Object.keys(DEFAULT_PRINT_COLORS).every(k => c[k] === DEFAULT_PRINT_COLORS[k]);
// What to store on the show: null when it's the usual grey and black
const printColorsJSON = (c) => isDefaultPrintColors(c) ? null : JSON.stringify(c);

module.exports = { DEFAULT_PRINT_COLORS, printColors, isDefaultPrintColors, printColorsJSON, isHex };
