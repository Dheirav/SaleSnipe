require('dotenv').config({ quiet: true });

const list = (v, fallback) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : fallback);

module.exports = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/salesnipe',
  // No fallback on purpose: a default secret in a public repo lets anyone sign tokens.
  jwtSecret: process.env.JWT_SECRET,
  origins: list(process.env.ALLOWED_ORIGINS, ['http://localhost:3001']),
  queries: list(process.env.TRACKED_QUERIES, [
    'boat airdopes', 'oneplus nord buds', 'realme buds wireless earbuds',
    'noise buds earbuds', 'jbl tws earbuds', 'sony wf earbuds',
  ]),
  // Single-store models searched for on the other store, per run.
  gapFill: Number(process.env.GAP_FILL ?? 25),
  refreshCron: process.env.REFRESH_CRON || '17 */6 * * *',
  // Pause between page loads, so the stores see a slow visitor and not a burst.
  pauseMs: Number(process.env.FETCH_PAUSE_MS ?? 8000),
  mail: {
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: process.env.EMAIL_SECURE === 'true',
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
    from: process.env.EMAIL_FROM || 'alerts@salesnipe.local',
  },
};
