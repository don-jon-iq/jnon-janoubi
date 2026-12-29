'use strict';

/**
 * Columns added after the first release. schema.sql only creates missing
 * tables, so an existing database gets its new columns here. Every column is
 * nullable or has a default: old rows stay valid, and an older version of the
 * app can still run on a migrated database.
 */
const ADDED_COLUMNS = {
  items: {
    old_price: 'INTEGER',                            // price before a discount
    status: "TEXT NOT NULL DEFAULT 'available'",     // available | soldout | hidden
    gallery: 'TEXT',                                 // JSON array: photos after the main one
    details: 'TEXT'                                  // JSON array of { label, value }
  }
};

function migrate(db) {
  db.transaction(() => {
    Object.keys(ADDED_COLUMNS).forEach((table) => {
      const existing = new Set(db.pragma(`table_info(${table})`).map((c) => c.name));
      Object.keys(ADDED_COLUMNS[table]).forEach((column) => {
        if (!existing.has(column)) {
          db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ADDED_COLUMNS[table][column]}`);
        }
      });
    });
  })();
}

module.exports = migrate;
