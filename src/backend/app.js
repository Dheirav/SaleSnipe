const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const config = require('./config');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: config.origins }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => {
    const ok = mongoose.connection.readyState === 1;
    res.status(ok ? 200 : 503).json({ ok });
  });
  app.use('/api/auth', require('./routes/auth'));
  app.use('/api/products', require('./routes/products'));
  app.use('/api/me', require('./routes/me'));
  app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

  // With a built frontend present, one process serves the whole app.
  const build = path.join(__dirname, '../frontend/build');
  if (fs.existsSync(build)) {
    app.use(express.static(build));
    app.get('*', (req, res) => res.sendFile(path.join(build, 'index.html')));
  }

  // Request bodies are never logged: they carry passwords.
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(`${req.method} ${req.path}:`, err);
    // Parser errors quote the raw input, which means nothing to a person.
    const message = status >= 500 ? 'Something went wrong' : err.type === 'entity.parse.failed' ? 'Invalid request' : err.message;
    res.status(status).json({ message });
  });
  return app;
}

module.exports = { createApp };
