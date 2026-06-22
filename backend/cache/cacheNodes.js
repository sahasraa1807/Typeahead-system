const cacheNodes = {
  nodeA: new Map(),
  nodeB: new Map(),
  nodeC: new Map()
};

const TTL = 10* 60 * 1000;

function setCache(node, key, value) {
  cacheNodes[node].set(key, {
    value,
    expiresAt: Date.now() + TTL
  });
}
function getCache(node, key) {
  console.log(
    "Checking cache:",
    node,
    key,
    cacheNodes[node].has(key)
  );

  const entry = cacheNodes[node].get(key);

  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    console.log("Expired");
    cacheNodes[node].delete(key);
    return null;
  }

  return entry.value;
}
module.exports = {
  cacheNodes,
  setCache,
  getCache
};