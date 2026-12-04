const { join } = require('path');
const express = require('express');
const { errorHandler } = require('./middleware');
const { globalLimiter } = require('./middleware/rateLimit');
const parseTrustProxy = require('./utils/parseTrustProxy');

const api = express();

// Behind a reverse proxy, set TRUST_PROXY so req.ip is the real client address
const trustProxy = parseTrustProxy(process.env.TRUST_PROXY);
if (trustProxy !== undefined) {
  api.set('trust proxy', trustProxy);
}

// Rate limiting (API, static files and index.html)
api.use(globalLimiter);

// Static files
api.use(express.static(join(__dirname, 'public')));
api.use('/uploads', express.static(join(__dirname, 'data/uploads')));
api.get(/^\/(?!api)/, (req, res) => {
  res.sendFile(join(__dirname, 'public/index.html'));
});

// Body parser
api.use(express.json());

// Link controllers with routes
api.use('/api/apps', require('./routes/apps'));
api.use('/api/config', require('./routes/config'));
api.use('/api/weather', require('./routes/weather'));
api.use('/api/categories', require('./routes/category'));
api.use('/api/bookmarks', require('./routes/bookmark'));
api.use('/api/queries', require('./routes/queries'));
api.use('/api/auth', require('./routes/auth'));
api.use('/api/themes', require('./routes/themes'));

// Custom error handler
api.use(errorHandler);

module.exports = api;
