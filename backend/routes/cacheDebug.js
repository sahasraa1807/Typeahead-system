const express = require("express");

const router = express.Router();

const {
  getNode
} = require("../cache/consistentHash");

const {
  getCache
} = require("../cache/cacheNodes");

router.get("/", (req, res) => {
  const prefix = req.query.prefix;

  const node = getNode(prefix);

  const data = getCache(node, prefix);

  res.json({
    prefix,
    node,
    hit: !!data
  });
});

module.exports = router;