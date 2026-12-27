const cron = require('node-cron');
const config = require('./config');
const { connect } = require('./db');
const { createApp } = require('./app');
const { refresh, isDue } = require('./services/refresh');
const { checkAlerts } = require('./services/alerts');

async function update() {
  try {
    const result = await refresh();
    if (result.skipped) return;
    console.log('refresh:', result);
    console.log('alerts:', await checkAlerts());
  } catch (err) {
    console.error('refresh failed:', err.message);
  }
}

function listen(app) {
  return new Promise((resolve, reject) => {
    const server = app.listen(config.port, () => resolve(server));
    server.on('error', (err) => reject(err.code === 'EADDRINUSE'
      ? new Error(`Port ${config.port} is already in use. Stop the other program, or set PORT in .env.`)
      : err));
  });
}

async function main() {
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error('Set JWT_SECRET to at least 32 random characters (see .env.example)');
  }
  // While its browser is open, puppeteer catches these signals and only closes
  // the browser, which would leave the server running and the port taken.
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit(0));
  await connect();
  await listen(createApp());
  console.log(`SaleSnipe on http://localhost:${config.port}`);
  cron.schedule(config.refreshCron, update);
  // A laptop is often off at the scheduled hour, so catch up on starting.
  if (await isDue()) {
    console.log('Prices are missing or old, fetching now. The site works meanwhile.');
    update();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
