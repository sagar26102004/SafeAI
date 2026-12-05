const {
  filterRecords, loadUsageData, serviceStatistics, summarize,
} = require('../utils/data');
const { getFilters, sendError } = require('../utils/http');

function createUsageController(dataProvider = loadUsageData) {
  function select(req, res) {
    const parsed = getFilters(req.query);
    if (parsed.error) return sendError(res, 400, 'INVALID_QUERY', parsed.error);
    const dataset = dataProvider();
    const rows = filterRecords(dataset.rows, parsed.filters);
    const allDates = [...new Set(filterRecords(dataset.rows, {
      startDate: parsed.filters.startDate,
      endDate: parsed.filters.endDate,
    }).map((row) => row.date))];
    return { dataset, rows, allDates };
  }

  return {
    health(req, res) {
      return res.json({ success: true, data: { status: 'ok' } });
    },
    usage(req, res) {
      try {
        const result = select(req, res);
        if (res.headersSent) return undefined;
        return res.json({ success: true, data: { records: result.rows, count: result.rows.length } });
      } catch (error) {
        console.error('Failed to load usage data:', error);
        return sendError(res, 500, 'DATA_READ_ERROR', 'Usage data could not be loaded.');
      }
    },
    summary(req, res) {
      try {
        const result = select(req, res);
        if (res.headersSent) return undefined;
        return res.json({ success: true, data: summarize(result.rows, result.allDates) });
      } catch (error) {
        console.error('Failed to load usage data:', error);
        return sendError(res, 500, 'DATA_READ_ERROR', 'Usage data could not be loaded.');
      }
    },
    services(req, res) {
      try {
        const result = select(req, res);
        if (res.headersSent) return undefined;
        return res.json({ success: true, data: { services: serviceStatistics(result.rows, result.allDates) } });
      } catch (error) {
        console.error('Failed to load usage data:', error);
        return sendError(res, 500, 'DATA_READ_ERROR', 'Usage data could not be loaded.');
      }
    },
  };
}

module.exports = { createUsageController };
