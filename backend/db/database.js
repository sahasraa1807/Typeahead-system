const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("./search.db");

db.serialize(() => {
  console.log("SQLite Connected");
});

module.exports = db;