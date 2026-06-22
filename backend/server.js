const express = require("express");
const cors    = require("cors");

const initializeDatabase = require("./db/initDB");
const loadDataset        = require("./loaders/loadDataset");
const loadTrie           = require("./services/loadTrie");
const suggestRoute       = require("./routes/suggest");
const cacheDebugRoute    = require("./routes/cacheDebug");
const searchRoute        = require("./routes/search");
const trendingRoute      = require("./routes/trending");
const metricsRoute       = require("./routes/metrics");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/suggest",     suggestRoute);
app.use("/cache/debug", cacheDebugRoute);
app.use("/search",      searchRoute);
app.use("/trending",    trendingRoute);
app.use("/metrics",     metricsRoute);

app.get("/", (req, res) => {
  res.json({ message: "Search Typeahead Backend Running" });
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// startup sequence: DB → dataset → trie (in order, no blind setTimeout)
initializeDatabase();
loadDataset(() => {
  loadTrie();
});