'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const express      = require('express');
const cors         = require('cors');
const helmet       = require('helmet');
const morgan       = require('morgan');
const compression  = require('compression');
const rateLimit    = require('express-rate-limit');
const path         = require('path');

const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

// Security
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*' }));

// Rate limiting
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { success: false, message: 'Too many requests' } }));
app.use('/api',      rateLimit({ windowMs: 15 * 60 * 1000, max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 200 }));

// Body parsing + compression
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(compression());
app.use(morgan('dev'));

// API Routes
app.use('/api/auth',       require('./routes/auth'));
app.use('/api/posts',      require('./routes/posts'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/tags',       require('./routes/tags'));
app.use('/api/media',      require('./routes/media'));
app.use('/api/users',      require('./routes/users'));
app.use('/api/comments',   require('./routes/comments'));

// Posts nested comments: /api/posts/:postId/comments
app.use('/api/posts/:postId/comments', require('./routes/comments'));

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok', timestamp: new Date() }));

// Serve React build
const publicDir = path.join(__dirname, '../public');
app.use(express.static(publicDir));
app.get(/.*/, (_, res) => res.sendFile(path.join(publicDir, 'index.html')));

// Error handlers
app.use(notFound);
app.use(errorHandler);

module.exports = app;
