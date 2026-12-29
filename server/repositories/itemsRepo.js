'use strict';

const db = require('../db/connection');
const { newId } = require('../id');

const listAllStmt = db.prepare('SELECT * FROM items ORDER BY sort_order ASC, created_at ASC');
const listByCollectionStmt = db.prepare(
  'SELECT * FROM items WHERE collection_id = ? ORDER BY sort_order ASC, created_at ASC'
);
const getByIdStmt = db.prepare('SELECT * FROM items WHERE id = ?');
const maxSortStmt = db.prepare(
  'SELECT COALESCE(MAX(sort_order), -1) AS maxSort FROM items WHERE collection_id = ?'
);
const countImageRefsStmt = db.prepare(`
  SELECT COUNT(*) AS count FROM items
   WHERE image = @path
      OR EXISTS (SELECT 1 FROM json_each(COALESCE(items.gallery, '[]')) WHERE json_each.value = @path)
`);
const insertStmt = db.prepare(`
  INSERT INTO items (id, collection_id, name, description, price, old_price, status, image, gallery, details,
                     sort_order, created_at, updated_at)
  VALUES (@id, @collection_id, @name, @description, @price, @old_price, @status, @image, @gallery, @details,
          @sort_order, @now, @now)
`);
const updateStmt = db.prepare(`
  UPDATE items
     SET collection_id = @collection_id, name = @name, description = @description, price = @price,
         old_price = @old_price, status = @status, image = @image, gallery = @gallery, details = @details,
         sort_order = @sort_order, updated_at = @now
   WHERE id = @id
`);
const deleteStmt = db.prepare('DELETE FROM items WHERE id = ?');
const setSortStmt = db.prepare('UPDATE items SET sort_order = ? WHERE id = ? AND collection_id = ?');

/** Database row -> item. `images` holds every photo, the main one first. */
function fromRow(row) {
  if (!row) { return null; }
  const { image, gallery, details, ...rest } = row;
  return {
    ...rest,
    images: (image ? [image] : []).concat(JSON.parse(gallery || '[]')),
    details: JSON.parse(details || '[]')
  };
}

function toParams(item) {
  const images = item.images || [];
  const details = item.details || [];
  return {
    id: item.id,
    collection_id: item.collection_id,
    name: item.name,
    description: item.description || null,
    price: item.price,
    old_price: item.old_price || null,
    status: item.status || 'available',
    image: images[0] || null,
    gallery: images.length > 1 ? JSON.stringify(images.slice(1)) : null,
    details: details.length > 0 ? JSON.stringify(details) : null,
    now: new Date().toISOString()
  };
}

function nextSort(collectionId) {
  return maxSortStmt.get(collectionId).maxSort + 1;
}

function listAll() {
  return listAllStmt.all().map(fromRow);
}

function listByCollection(collectionId) {
  return listByCollectionStmt.all(collectionId).map(fromRow);
}

function getById(id) {
  return fromRow(getByIdStmt.get(id));
}

function create(data) {
  const id = newId('item');
  insertStmt.run({ ...toParams({ ...data, id }), sort_order: nextSort(data.collection_id) });
  return getById(id);
}

/** Save a full item. Moving it to another collection puts it last there. */
function update(item) {
  const before = getByIdStmt.get(item.id);
  const moved = before.collection_id !== item.collection_id;
  updateStmt.run({
    ...toParams(item),
    sort_order: moved ? nextSort(item.collection_id) : before.sort_order
  });
  return getById(item.id);
}

function remove(id) {
  return deleteStmt.run(id).changes > 0;
}

function reorder(collectionId, orderedIds) {
  db.transaction(() => {
    orderedIds.forEach((id, index) => setSortStmt.run(index, id, collectionId));
  })();
}

function countImageRefs(imagePath) {
  return countImageRefsStmt.get({ path: imagePath }).count;
}

module.exports = { listAll, listByCollection, getById, create, update, remove, reorder, countImageRefs };
