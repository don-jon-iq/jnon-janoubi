'use strict';

const express = require('express');
const collectionsRepo = require('../repositories/collectionsRepo');
const itemsRepo = require('../repositories/itemsRepo');
const { validateBody } = require('../middleware/validate');
const { verifyCsrf } = require('../middleware/csrf');
const { ApiError } = require('../middleware/error');
const { createItemSchema, updateItemSchema, reorderItemsSchema } = require('../schemas/item.schema');

const router = express.Router();

/** Rules that need the whole item or the database, so zod can't check them. */
function assertValid(item) {
  if (!collectionsRepo.getById(item.collection_id)) {
    throw new ApiError(422, 'VALIDATION', 'المجموعة غير موجودة، اختر مجموعة ثانية');
  }
  if (item.old_price && item.old_price <= item.price) {
    throw new ApiError(422, 'VALIDATION', 'السعر قبل الخصم لازم يكون أكبر من السعر الحالي');
  }
}

function findItem(req) {
  const item = itemsRepo.getById(req.params.id);
  if (!item) { throw new ApiError(404, 'NOT_FOUND', 'المادة غير موجودة'); }
  return item;
}

router.get('/', (req, res) => {
  res.json({ ok: true, data: itemsRepo.listAll() });
});

router.post('/', verifyCsrf, validateBody(createItemSchema), (req, res) => {
  assertValid(req.validated);
  res.status(201).json({ ok: true, data: itemsRepo.create(req.validated) });
});

router.put('/reorder', verifyCsrf, validateBody(reorderItemsSchema), (req, res) => {
  itemsRepo.reorder(req.validated.collection_id, req.validated.order);
  res.json({ ok: true, data: { reordered: true } });
});

// Partial update: only the fields sent are changed.
router.patch('/:id', verifyCsrf, validateBody(updateItemSchema), (req, res) => {
  const item = { ...findItem(req), ...req.validated };
  assertValid(item);
  res.json({ ok: true, data: itemsRepo.update(item) });
});

router.delete('/:id', verifyCsrf, (req, res) => {
  itemsRepo.remove(findItem(req).id);
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
