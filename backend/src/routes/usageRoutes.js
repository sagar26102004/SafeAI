const express = require('express');
const { createUsageController } = require('../controllers/usageController');

function createUsageRoutes(controller = createUsageController()) {
  const router = express.Router();
  router.get('/health', controller.health);
  router.get('/usage', controller.usage);
  router.get('/usage/summary', controller.summary);
  router.get('/services', controller.services);
  return router;
}

module.exports = { createUsageRoutes };
