const metrics = {
  cacheHits: 0,
  cacheMisses: 0,
  dbReads: 0,
  dbWrites: 0,
  latencies: []
};

function recordLatency(ms) {
  metrics.latencies.push(ms);

  if (metrics.latencies.length > 1000) {
    metrics.latencies.shift();
  }
}

function getMetrics() {
  const sorted = [...metrics.latencies].sort((a, b) => a - b);

  const p95 =
    sorted.length > 0
      ? sorted[Math.floor(sorted.length * 0.95)]
      : 0;

  return {
    ...metrics,
    p95
  };
}

module.exports = {
  metrics,
  recordLatency,
  getMetrics
};