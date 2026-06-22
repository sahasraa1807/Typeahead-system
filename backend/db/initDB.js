const db = require("./database");

function initializeDatabase() {
 db.run(`
CREATE TABLE IF NOT EXISTS queries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  query TEXT UNIQUE,
  count INTEGER DEFAULT 0,
  recentCount INTEGER DEFAULT 0,
  updatedAt INTEGER DEFAULT 0
)
`);

  console.log("Database Initialized");
}

module.exports = initializeDatabase;