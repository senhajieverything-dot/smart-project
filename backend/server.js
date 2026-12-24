const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const cfg = require('./src/config/env');
const connectDb = require('./src/config/db');
const routes = require('./src/routes');
const Measurement = require('./src/models/Measurement');
const mqttClient = require('./src/mqtt/client');
const handlers = require('./src/mqtt/handlers');
const watchdog = require('./src/services/watchdog');
const { general } = require('./src/middleware/rateLimit');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');

async function main() {
  await connectDb();
  await Measurement.createCollection().catch(() => {});
  await Measurement.syncIndexes().catch((e) => console.warn('index mesures:', e.message));

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: cfg.corsOrigins }));
  app.use(express.json({ limit: '50kb' }));
  app.use(morgan('dev'));
  app.use('/api', general, routes);
  app.use(notFound);
  app.use(errorHandler);

  app.listen(cfg.port, () => console.log('API sur http://localhost:' + cfg.port + '/api'));

  mqttClient.start(handlers.dispatch);
  watchdog.start();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
