const express = require("express");
const router = express.Router();

const db = require("../db/database");

router.get("/", (req, res) => {
  db.all(
    `
    SELECT query,recentCount,count
    FROM queries
    ORDER BY recentCount DESC
    LIMIT 10
    `,
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json(err);
      }

      res.json(rows);
    }
  );
});

module.exports = router;