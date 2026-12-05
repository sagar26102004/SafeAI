const express = require('express');
const { createUsageRoutes } = require('./routes/usageRoutes');
const { sendError } = require('./utils/http');

function createApp(options = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());
  app.use('/api', createUsageRoutes(options.controller));
  app.use((req, res) => sendError(res, 404, 'NOT_FOUND', `Route not found: ${req.method} ${req.path}`));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') {
      return sendError(res, 400, 'INVALID_JSON', 'Request body must be valid JSON.');
    }
    if (error.type === 'entity.too.large') {
      return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
    }
    return sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected server error occurred.');
  });
  return app;
}

module.exports = { createApp };
