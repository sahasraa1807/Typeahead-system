const fs  = require("fs");
const csv = require("csv-parser");
const db  = require("../db/database");

function loadDataset(onComplete) {
  // skip if data already exists
  db.get("SELECT COUNT(*) as cnt FROM queries", [], (err, row) => {
    if (row && row.cnt > 0) {
      console.log(`Dataset already in DB (${row.cnt} rows), skipping CSV load`);
      if (onComplete) onComplete();
      return;
    }

    const rows = [];

    fs.createReadStream("./data/queries.csv")
      .pipe(csv())
      .on("data", (data) => rows.push(data))
      .on("end", () => {
        console.log(`Inserting ${rows.length} rows into DB...`);

        // batch into chunks of 5000 rows, each chunk in its own transaction
        const chunkSize = 5000;
        let offset = 0;

        function insertChunk() {
          const chunk = rows.slice(offset, offset + chunkSize);
          if (chunk.length === 0) {
            // all done
            console.log(`Dataset loaded: ${rows.length} queries`);
            if (onComplete) onComplete();
            return;
          }

          db.run("BEGIN");
          const stmt = db.prepare(
            `INSERT OR IGNORE INTO queries(query, count, recentCount, updatedAt)
             VALUES (?, ?, ?, ?)`
          );
          chunk.forEach((row) => {
            stmt.run([row.query.toLowerCase(), Number(row.count), 0, Date.now()]);
          });
          stmt.finalize();
          db.run("COMMIT", (err) => {
            if (err) { console.error("Commit error:", err); return; }
            offset += chunkSize;
            insertChunk();   // next chunk
          });
        }

        insertChunk();
      });
  });
}

module.exports = loadDataset;
