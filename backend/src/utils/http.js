const { isValidDate } = require('./data');

function getFilters(query) {
  const { service, startDate, endDate } = query;
  if (service !== undefined && (typeof service !== 'string' || !service.trim())) {
    return { error: 'service must be a non-empty string.' };
  }
  if (startDate !== undefined && !isValidDate(startDate)) {
    return { error: 'startDate must be a valid date in YYYY-MM-DD format.' };
  }
  if (endDate !== undefined && !isValidDate(endDate)) {
    return { error: 'endDate must be a valid date in YYYY-MM-DD format.' };
  }
  if (startDate && endDate && startDate > endDate) {
    return { error: 'startDate must be on or before endDate.' };
  }
  return { filters: { service, startDate, endDate } };
}

function sendError(res, status, code, message) {
  return res.status(status).json({ success: false, error: { code, message } });
}

module.exports = { getFilters, sendError };
