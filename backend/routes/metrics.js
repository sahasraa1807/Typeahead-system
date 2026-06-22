const express = require("express");
const router = express.Router();
const { getMetrics } = require("../services/metrics");

router.get("/", (req, res) => {
  const m = getMetrics();
  const total = m.cacheHits + m.cacheMisses;
  const hitRate = total === 0 ? 0 : ((m.cacheHits / total) * 100).toFixed(2);

  const avgLatency =
    m.latencies.length === 0
      ? 0
      : (m.latencies.reduce((a, b) => a + b, 0) / m.latencies.length).toFixed(2);

  res.json({
    cacheHits: m.cacheHits,
    cacheMisses: m.cacheMisses,
    hitRate: `${hitRate}%`,
    p95Latency: `${m.p95}ms`,
    avgLatency: `${avgLatency}ms`,
    dbWrites: m.dbWrites,
    dbReads: m.dbReads
  });
});

module.exports = router;