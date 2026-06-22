const express = require("express");

const router = express.Router();

const trie = require("../services/trieStore");

const {
  getNode
} = require("../cache/consistentHash");

const {
  getCache,
  setCache
} = require("../cache/cacheNodes");

const {
  metrics,
  recordLatency
} = require("../services/metrics");

const {
  calculateScore
} = require("../services/ranking");

router.get("/", (req, res) => {
  const start = Date.now();

  const prefix = req.query.q;

  if (!prefix) {
    return res.json([]);
  }

  const node = getNode(prefix);

  const cached = getCache(node, prefix);

  if (cached) {
    metrics.cacheHits++;

    recordLatency(Date.now() - start);

    return res.json({
      source: "CACHE",
      node,
      suggestions: cached
    });
  }

  metrics.cacheMisses++;

  const results = trie
    .searchPrefix(prefix)
    .sort(
  (a, b) =>
    calculateScore(b) -
    calculateScore(a)
)
    .slice(0, 10);

  setCache(node, prefix, results);

  recordLatency(Date.now() - start);

  res.json({
    source: "TRIE",
    node,
    suggestions: results
  });
});

module.exports = router;