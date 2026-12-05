const { createUsageController } = require('../backend/src/controllers/usageController');

const controller = createUsageController();

function getOnly(handler) {
  return (req, res) => {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json({
        success: false,
        error: { code: 'METHOD_NOT_ALLOWED', message: 'Only GET requests are supported.' },
      });
    }
    return handler(req, res);
  };
}

module.exports = {
  health: getOnly(controller.health),
  usage: getOnly(controller.usage),
  summary: getOnly(controller.summary),
  services: getOnly(controller.services),
};
