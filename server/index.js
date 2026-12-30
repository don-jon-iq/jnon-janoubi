'use strict';

const config = require('./config');
const seed = require('./db/seed'); // requiring this opens the DB + applies the schema
const buildApp = require('./app');

const seeded = seed();

const app = buildApp();

app.listen(config.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`جنون جنوبي server listening on :${config.PORT} (${config.NODE_ENV})${seeded ? ' — imported the product catalog' : ''}`);
});
