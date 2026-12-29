'use strict';

const crypto = require('crypto');

/** Short random id. Names are Arabic, so ids can't be derived from them. */
function newId(prefix) {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

module.exports = { newId };
