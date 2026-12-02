// The folder an Open box was last used in, for each kind of file (userData/folders.json). Electron
// otherwise starts every Open box in Downloads.
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const file = () => path.join(app.getPath('userData'), 'folders.json');
function read() { try { return JSON.parse(fs.readFileSync(file(), 'utf8')) || {}; } catch (e) { return {}; } }

// { defaultPath } for the Open box's options (empty when the folder is gone, e.g. an unplugged drive)
function lastFolder(kind) {
  const folder = read()[kind];
  return typeof folder === 'string' && fs.existsSync(folder) ? { defaultPath: folder } : {};
}

function rememberFolder(kind, chosenFile) {
  try { fs.writeFileSync(file(), JSON.stringify({ ...read(), [kind]: path.dirname(chosenFile) }, null, 2)); } catch (e) {}
}

module.exports = { lastFolder, rememberFolder };
