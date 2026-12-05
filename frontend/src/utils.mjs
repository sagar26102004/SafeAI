export const formatNumber = (value) => new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
}).format(value ?? 0);

export const formatCompact = (value) => new Intl.NumberFormat('en-US', {
  notation: 'compact', maximumFractionDigits: 1,
}).format(value ?? 0);

export const formatPercent = (value, digits = 1) => `${(value * 100).toFixed(digits)}%`;

export function getInsights(dailyUsage, serviceStats) {
  if (!dailyUsage.length) return [];
  const insights = [];
  const ordered = [...dailyUsage].sort((a, b) => a.date.localeCompare(b.date));
  const values = ordered.map((day) => day.requests);
  const medianValues = [...values].sort((a, b) => a - b);
  const middle = Math.floor(medianValues.length / 2);
  const median = medianValues.length % 2
    ? medianValues[middle]
    : (medianValues[middle - 1] + medianValues[middle]) / 2;
  const spike = ordered.find((day) => median > 0 && day.requests >= median * 1.8);

  if (spike) {
    insights.push({
      type: 'spike',
      title: 'Usage spike detected',
      detail: `${new Date(`${spike.date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} recorded ${formatCompact(spike.requests)} requests, at least 80% above the selected period median.`,
    });
  }

  if (ordered.length >= 6) {
    const windowSize = Math.max(2, Math.floor(ordered.length / 4));
    const average = (items) => items.reduce((total, day) => total + day.requests, 0) / items.length;
    const beginning = average(ordered.slice(0, windowSize));
    const ending = average(ordered.slice(-windowSize));
    const change = beginning === 0 ? 0 : (ending - beginning) / beginning;
    if (change <= -0.1) {
      insights.push({
        type: 'decline',
        title: 'Usage is declining',
        detail: `Average daily requests in the latest ${windowSize} days are ${Math.abs(change * 100).toFixed(1)}% lower than the first ${windowSize} days.`,
      });
    }
  }

  const busiest = [...serviceStats].sort((a, b) => b.totalRequests - a.totalRequests)[0];
  if (busiest && serviceStats.length > 1) {
    const total = serviceStats.reduce((sum, service) => sum + service.totalRequests, 0);
    const share = total ? busiest.totalRequests / total : 0;
    if (share >= 0.35) {
      insights.push({
        type: 'service',
        title: `${busiest.service} leads usage`,
        detail: `This service accounts for ${formatPercent(share)} of requests in the selected date range.`,
      });
    }
  }

  return insights;
}

export function trendForService(service, dailyUsage) {
  const values = dailyUsage
    .filter((day) => day.service === service)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (values.length < 2) return null;
  const midpoint = Math.ceil(values.length / 2);
  const first = values.slice(0, midpoint).reduce((sum, day) => sum + day.requests, 0);
  const last = values.slice(midpoint).reduce((sum, day) => sum + day.requests, 0);
  const firstDaily = first / midpoint;
  const lastDaily = last / (values.length - midpoint);
  if (!firstDaily) return null;
  return (lastDaily - firstDaily) / firstDaily;
}
