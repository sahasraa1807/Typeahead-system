const express = require("express");

const router = express.Router();

const {
  addToBuffer
} = require("../services/batchWriter");

router.post("/", (req, res) => {
  const { query } = req.body;

  if (!query) {
    return res.status(400).json({
      error: "query required"
    });
  }

  addToBuffer(query.toLowerCase());

  res.json({
    message: "Searched"
  });
});

module.exports = router;