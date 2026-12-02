// Every spot, scene, character and cue has a hidden permanent id (uid). Row ids change when a show file
// is imported or a show is duplicated; uid doesn't, so two copies of a show can be matched row by row
// (for comparing versions later). It's the same in every copy, so it is NOT unique across shows.
// Only ever set here, by the database itself: never write uid anywhere else.
const TABLES = ['spots', 'scenes', 'characters', 'cues'];

// Must run before touchShowTriggers: giving old rows their ids must not mark shows as modified
function ensurePermanentIds(db) {
  db.transaction(() => {
    for (const table of TABLES) {
      const has = db.prepare(`PRAGMA table_info(${table})`).all().some(c => c.name === 'uid');
      if (!has) db.exec(`ALTER TABLE ${table} ADD COLUMN uid TEXT DEFAULT NULL`);
      if (db.prepare(`SELECT 1 FROM ${table} WHERE uid IS NULL OR uid = '' LIMIT 1`).get()) {
        db.exec(`DROP TRIGGER IF EXISTS touch_show_${table}_update`); // touchShowTriggers puts it back
        db.exec(`UPDATE ${table} SET uid = lower(hex(randomblob(16))) WHERE uid IS NULL OR uid = ''`);
      }
      // New rows get one however they're made; a row that arrives with one (import, undo) keeps it
      db.exec(`CREATE TRIGGER IF NOT EXISTS permanent_id_${table} AFTER INSERT ON ${table}
        WHEN NEW.uid IS NULL OR NEW.uid = ''
        BEGIN UPDATE ${table} SET uid = lower(hex(randomblob(16))) WHERE id = NEW.id; END`);
    }
  })();
}

module.exports = { ensurePermanentIds, TABLES };
