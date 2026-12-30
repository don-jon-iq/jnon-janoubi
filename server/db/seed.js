'use strict';

const db = require('./connection');
const CATALOG = require('./catalog');

const IMPORT_ID = 'catalog-2026-12';

const SETTINGS = {
  WHATSAPP_NUMBER: '9647805371063',
  CURRENCY: 'د.ع'
};

/**
 * Adds missing default settings, and imports the product catalog exactly once
 * per database. The import is recorded in `imports`, so later restarts never
 * bring back products that were edited or deleted in /admin. Existing rows are
 * never overwritten, and nothing here can fail on a row that already exists
 * (a crash at startup is a 502 for every customer).
 *
 * Returns true when the catalog was imported by this call.
 */
function seed() {
  const now = new Date().toISOString();

  return db.transaction(() => {
    const insertSetting = db.prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT DO NOTHING'
    );
    Object.keys(SETTINGS).forEach((key) => insertSetting.run(key, SETTINGS[key]));

    const claimed = db.prepare(
      'INSERT INTO imports (id, applied_at) VALUES (?, ?) ON CONFLICT DO NOTHING'
    ).run(IMPORT_ID, now).changes > 0;
    if (!claimed) { return false; }

    const insertCollection = db.prepare(`
      INSERT INTO collections (id, name, description, available, sort_order, created_at, updated_at)
      VALUES (@id, @name, @description, 1, @sort_order, @now, @now)
      ON CONFLICT DO NOTHING
    `);
    const insertItem = db.prepare(`
      INSERT INTO items (id, collection_id, name, description, price, image, gallery, details,
                         sort_order, created_at, updated_at)
      VALUES (@id, @collection_id, @name, @description, @price, @image, @gallery, @details,
              @sort_order, @now, @now)
      ON CONFLICT DO NOTHING
    `);
    const { first } = db.prepare(
      'SELECT COALESCE(MAX(sort_order), -1) + 1 AS first FROM collections'
    ).get();

    CATALOG.forEach((collection, c) => {
      insertCollection.run({
        id: collection.id,
        name: collection.name,
        description: collection.description,
        sort_order: first + c,
        now
      });
      collection.items.forEach((item, i) => {
        const [image, ...gallery] = item.images;
        insertItem.run({
          id: item.id,
          collection_id: collection.id,
          name: item.name,
          description: item.description || null,
          price: item.price,
          image,
          gallery: gallery.length > 0 ? JSON.stringify(gallery) : null,
          details: item.details ? JSON.stringify(item.details) : null,
          sort_order: i,
          now
        });
      });
    });
    return true;
  })();
}

module.exports = seed;
