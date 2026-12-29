'use strict';

const settingsRepo = require('../repositories/settingsRepo');
const collectionsRepo = require('../repositories/collectionsRepo');
const itemsRepo = require('../repositories/itemsRepo');

/**
 * Assemble the nested object the public storefront reads as STORE_CONFIG
 * (note: DB column `description` maps to the JSON key `desc`). Hidden items
 * are left out entirely. `image` is the main photo, `images` is all of them.
 */
function assembleStore() {
  const settings = settingsRepo.getAll();

  const collections = collectionsRepo.list().map((c) => ({
    id: c.id,
    name: c.name,
    tag: c.tag || undefined,
    desc: c.description || '',
    image: c.image || '',
    available: c.available === 1,
    items: itemsRepo.listByCollection(c.id).filter((it) => it.status !== 'hidden').map((it) => ({
      id: it.id,
      name: it.name,
      desc: it.description || '',
      price: it.price,
      oldPrice: it.old_price || undefined,
      soldOut: it.status === 'soldout',
      image: it.images[0] || '',
      images: it.images,
      details: it.details
    }))
  }));

  return {
    WHATSAPP_NUMBER: settings.WHATSAPP_NUMBER || '',
    CURRENCY: settings.CURRENCY || 'د.ع',
    COLLECTIONS: collections
  };
}

module.exports = { assembleStore };
