const trie = require("./trieStore");
const { cacheNodes } = require("../cache/cacheNodes");
const { getNode } = require("../cache/consistentHash");
const db = require("../db/database");
const { metrics } = require("./metrics");

const buffer = {};

function addToBuffer(query) {
  buffer[query] = (buffer[query] || 0) + 1;
}

// invalidate only the cache keys affected by this query
function invalidatePrefixes(query) {
  for (let i = 1; i <= query.length; i++) {
    const prefix = query.slice(0, i);
    const node = getNode(prefix);
    cacheNodes[node].delete(prefix);
  }
}

function flushBuffer() {
  console.log("BUFFER:", buffer);
  const entries = Object.entries(buffer);

  if (entries.length === 0) return;

  console.log(`Flushing ${entries.length} aggregated queries`);

  entries.forEach(([query, increment]) => {
    db.run(
      `INSERT INTO queries (query, count, recentCount, updatedAt)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(query)
       DO UPDATE SET
         count = count + ?,
         recentCount = recentCount + ?,
         updatedAt = ?`,
      [query, increment, increment, Date.now(), increment, increment, Date.now()],
      function (err) {
        if (err) { console.error(err); return; }

        metrics.dbWrites++;

        // read actual total from DB so the trie count is always correct
        db.get(
          "SELECT count, recentCount FROM queries WHERE query = ?",
          [query],
          (err, row) => {
            if (row) trie.insert(query, row.count, row.recentCount);
          }
        );

        // only remove cache entries for prefixes of this query
        invalidatePrefixes(query);
        console.log(`Cache invalidated for prefixes of "${query}"`);
      }
    );
  });

  Object.keys(buffer).forEach((key) => delete buffer[key]);
}

setInterval(flushBuffer, 10000);

module.exports = { addToBuffer, flushBuffer };