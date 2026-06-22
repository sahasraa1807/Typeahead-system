const crypto = require("crypto");

const nodes = ["nodeA", "nodeB", "nodeC"];

function hash(value) {
  return parseInt(
    crypto
      .createHash("md5")
      .update(value)
      .digest("hex")
      .substring(0, 8),
    16
  );
}

const ring = nodes
  .map((node) => ({
    node,
    hash: hash(node)
  }))
  .sort((a, b) => a.hash - b.hash);

function getNode(key) {
  const keyHash = hash(key);

  for (const entry of ring) {
    if (keyHash <= entry.hash) {
      return entry.node;
    }
  }

  return ring[0].node;
}

module.exports = {
  getNode,
  hash,
  ring
};