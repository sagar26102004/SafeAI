async function get(path, signal) {
  const response = await fetch(path, { signal });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    throw new Error(body?.error?.message || `Request failed (${response.status})`);
  }
  return body.data;
}

export const api = {
  usage: (query, signal) => get(`/api/usage${query}`, signal),
  summary: (query, signal) => get(`/api/usage/summary${query}`, signal),
  services: (query, signal) => get(`/api/services${query}`, signal),
};

export function queryString({ service, startDate, endDate } = {}) {
  const params = new URLSearchParams();
  if (service) params.set('service', service);
  if (startDate) params.set('startDate', startDate);
  if (endDate) params.set('endDate', endDate);
  const query = params.toString();
  return query ? `?${query}` : '';
}
