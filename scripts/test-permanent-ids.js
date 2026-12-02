// Tests src/permanentIds.js on a COPY of the local database. Run:
//   ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron scripts/test-permanent-ids.js
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const Database = require('better-sqlite3');
const { ensurePermanentIds, TABLES } = require('../src/permanentIds');
const { exportShow, importShow } = require('../src/showFile');
const givenNotes = require('../src/givenNotes');

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'spotplot-uids-'));
try {
  const live = new Database(process.argv[2] || path.join(os.homedir(), 'Library/Application Support/SpotPlot/followspot.db'), { readonly: true });
  fs.writeFileSync(path.join(work, 't.db'), live.serialize()); // includes changes still in the WAL
  live.close();
  const db = new Database(path.join(work, 't.db'));
  givenNotes.ensureTable(db);
  // Back to how a 0.5 database looks: no uid, with the app's own "modified" triggers in place
  for (const t of TABLES) {
    db.exec(`DROP TRIGGER IF EXISTS permanent_id_${t}`);
    if (db.prepare(`PRAGMA table_info(${t})`).all().some(c => c.name === 'uid')) db.exec(`ALTER TABLE ${t} DROP COLUMN uid`);
  }
  const main = fs.readFileSync(path.join(__dirname, '../src/main.js'), 'utf8');
  const touchShowTriggers = new Function(main.match(/function touchShowTriggers\(db\) \{[\s\S]*?\n\}/)[0] + '; return touchShowTriggers;')();
  touchShowTriggers(db);
  const stamps = () => JSON.stringify(db.prepare('SELECT id, updated_at FROM shows ORDER BY id').all());
  const ids = () => JSON.stringify(TABLES.map(t => db.prepare(`SELECT id, uid FROM ${t} ORDER BY id`).all()));

  db.exec("UPDATE shows SET updated_at = '2020-01-01 00:00:00'");
  const before = stamps();
  ensurePermanentIds(db); touchShowTriggers(db);
  assert.strictEqual(stamps(), before, 'giving ids changed a show\'s modified time');
  for (const t of TABLES) {
    const r = db.prepare(`SELECT count(*) n, count(DISTINCT uid) u FROM ${t}`).get();
    assert.strictEqual(r.n, r.u, t + ': every row has its own id');
  }
  const first = ids();
  ensurePermanentIds(db); touchShowTriggers(db);
  assert.strictEqual(ids(), first, 'ids changed on the second launch');
  assert.strictEqual(stamps(), before);

  const showId = db.prepare('SELECT show_id FROM cues GROUP BY show_id ORDER BY count(*) DESC').get().show_id;
  // Edits still stamp the show
  db.prepare("UPDATE cues SET lq_number = lq_number || 'x' WHERE id = (SELECT id FROM cues WHERE show_id = ? LIMIT 1)").run(showId);
  assert.notStrictEqual(db.prepare('SELECT updated_at u FROM shows WHERE id = ?').get(showId).u, '2020-01-01 00:00:00');
  // A new cue gets one; its row id comes back right; deleting and undoing keeps it
  const id = db.prepare('INSERT INTO cues (show_id, sort_order, lq_number) VALUES (?, 1, ?)').run(showId, 'new').lastInsertRowid;
  const row = db.prepare('SELECT * FROM cues WHERE id = ?').get(id);
  assert(row.lq_number === 'new' && /^[0-9a-f]{32}$/.test(row.uid));
  db.prepare('DELETE FROM cues WHERE id = ?').run(id);
  const cols = Object.keys(row);
  db.prepare(`INSERT OR REPLACE INTO cues (${cols}) VALUES (${cols.map(() => '?')})`).run(...cols.map(c => row[c]));
  assert.strictEqual(db.prepare('SELECT uid FROM cues WHERE id = ?').get(id).uid, row.uid);
  // Export → import keeps every id; a file from before ids gets new ones
  const data = JSON.parse(JSON.stringify(exportShow(db, showId)));
  const imagesDir = path.join(work, 'images');
  const copy = exportShow(db, importShow(db, data, { imagesDir }).showId);
  const uids = rows => rows.map(r => r.uid).sort();
  for (const t of TABLES) assert.deepStrictEqual(uids(copy[t]), uids(data[t]), t + ' ids survive a file');
  for (const t of TABLES) data[t].forEach(r => delete r.uid);
  const old = exportShow(db, importShow(db, data, { imagesDir }).showId);
  for (const t of TABLES) assert(old[t].every(r => /^[0-9a-f]{32}$/.test(r.uid)), t + ' from an old file');
  console.log('PASSED');
} finally { fs.rmSync(work, { recursive: true, force: true }); }
