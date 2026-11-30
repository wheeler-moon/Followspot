// Gel colors for swatches and the color load, from the makers' own color for each gel (src/gels.json).
// A frame with several gels ("R02+R132") uses the first. A gel that isn't in the catalog
// (typed by hand) has no known color: gelColor returns null and callers draw it clear/white.
const GELS = require('./gels.json');

const COLORS = {}, NAMES = {};
for (const [, number, name, color] of GELS) {
  if (color) COLORS[number.toUpperCase()] = color;
  if (name) NAMES[number.toUpperCase()] = name;
}

function gelColor(gelNumber) {
  if (!gelNumber) return null;
  const first = String(gelNumber).split('+')[0].toUpperCase().replace(/\s/g, '');
  return COLORS[first] || null;
}

// The catalog name for one gel number ("R132" → "Quarter Hamburg Frost"), or '' when it isn't in the catalog
function gelName(gelNumber) {
  return gelNumber ? NAMES[String(gelNumber).toUpperCase().replace(/\s/g, '')] || '' : '';
}

module.exports = { gelColor, gelName };
