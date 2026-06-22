const db = require("../db/database");
const trie = require("./trieStore");

function loadTrie() {
  db.all(
    "SELECT query,count,recentCount FROM queries",
    [],
    (err, rows) => {
      if (err) {
        console.error(err);
        return;
      }

      rows.forEach((row) => {
        trie.insert(row.query, row.count, row.recentCount);
      });

      console.log(`Trie Loaded: ${rows.length} queries`);
    }
  );
}

module.exports = loadTrie;