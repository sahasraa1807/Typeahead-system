# 🔍 Search Typeahead System

A full-stack search typeahead application built as a High-Level Design (HLD) assignment. It demonstrates real-world data system design concepts: prefix-based suggestion, distributed caching with consistent hashing, recency-aware ranking, and batch writes.

---

## 📸 Preview

> Dark-themed UI with live prefix suggestions, search count display, cache node badge, and trending section.

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- npm

### 1. Install dependencies

```bash
# Backend
cd backend
npm install

# Frontend (new terminal)
cd frontend
npm install
```

### 2. Generate the dataset (one time only)

```bash
# From the project root (hld/)
node generate_dataset.js
```

This creates `backend/data/queries.csv` with **100,000+ realistic search queries** and Zipf-distributed counts.

### 3. Start the backend

```bash
cd backend
node server.js
```

**First run** — loads 103K rows into SQLite and builds the trie (~5 seconds):
```
SQLite Connected
Database Initialized
Server running on port 5000
Inserting 103620 rows into DB...
Dataset loaded: 103620 queries
Trie Loaded: 103620 queries   ✅ ready
```

**Every restart after that** — skips CSV, loads trie directly (~1 second):
```
Dataset already in DB (103620 rows), skipping CSV load
Trie Loaded: 103620 queries   ✅ ready
```

### 4. Start the frontend

```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

> ⚠️ Both terminals must be running at the same time. Backend = port 5000, Frontend = port 5173.

---

## 📁 Project Structure

```
hld/
├── generate_dataset.js        # One-time dataset generator (100K+ queries)
├── backend/
│   ├── server.js              # Express entry point
│   ├── search.db              # SQLite database (auto-created on first run)
│   ├── data/
│   │   └── queries.csv        # Dataset: query, count (103K rows)
│   ├── db/
│   │   ├── database.js        # SQLite connection singleton
│   │   └── initDB.js          # Table creation
│   ├── loaders/
│   │   └── loadDataset.js     # CSV → SQLite (chunked transactions)
│   ├── cache/
│   │   ├── consistentHash.js  # MD5-based hash ring
│   │   └── cacheNodes.js      # 3 in-memory cache nodes with TTL
│   ├── services/
│   │   ├── trie.js            # Trie data structure
│   │   ├── trieStore.js       # Singleton trie instance
│   │   ├── loadTrie.js        # SQLite → Trie on startup
│   │   ├── batchWriter.js     # In-memory buffer + periodic flush
│   │   ├── ranking.js         # Recency-aware score formula
│   │   └── metrics.js         # Cache hits, latency, DB counters
│   └── routes/
│       ├── suggest.js         # GET /suggest?q=
│       ├── search.js          # POST /search
│       ├── trending.js        # GET /trending
│       ├── cacheDebug.js      # GET /cache/debug?prefix=
│       └── metrics.js         # GET /metrics
└── frontend/
    └── src/
        ├── App.jsx
        ├── App.css
        ├── components/
        │   ├── SearchBox.jsx  # Input, debounce, keyboard nav
        │   ├── Suggestions.jsx
        │   └── Trending.jsx
        └── services/
            └── api.js         # Axios base config
```

---

## 🌐 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/suggest?q=<prefix>` | Returns top-10 prefix-matching suggestions sorted by score |
| `POST` | `/search` | Body: `{ "query": "..." }` — records a search, returns `{"message":"Searched"}` |
| `GET` | `/trending` | Returns top-10 recently searched queries |
| `GET` | `/cache/debug?prefix=<prefix>` | Shows which cache node owns the prefix and if it's a hit |
| `GET` | `/metrics` | Returns cache hit rate, p95 latency, DB write count |

### Example Responses

**GET /suggest?q=sql**
```json
{
  "source": "CACHE",
  "node": "nodeC",
  "suggestions": [
    { "query": "sql", "count": 295409, "recentCount": 0 },
    { "query": "sqlite", "count": 117726, "recentCount": 0 }
  ]
}
```

**GET /cache/debug?prefix=sql**
```json
{ "prefix": "sql", "node": "nodeC", "hit": true }
```

**GET /metrics**
```json
{
  "cacheHits": 42,
  "cacheMisses": 8,
  "hitRate": "84.00%",
  "p95Latency": "2ms",
  "avgLatency": "1.20ms",
  "dbWrites": 3,
  "dbReads": 0
}
```

---

## 🏗️ Architecture

```
Browser (React + Vite)
        │
        │  GET /suggest?q=   (debounced 300ms)
        │  POST /search
        │  GET /trending
        │
        ▼
  Express Server :5000
        │
        ├─ GET /suggest?q=prefix
        │       │
        │       ├─ consistentHash.getNode(prefix)  →  nodeA | nodeB | nodeC
        │       │
        │       ├─ CACHE HIT  → return result immediately
        │       │
        │       └─ CACHE MISS → Trie.searchPrefix(prefix)
        │                           → sort by score
        │                           → slice top 10
        │                           → store in cache node
        │                           → return result
        │
        ├─ POST /search
        │       └─ batchWriter.addToBuffer(query)
        │                   │
        │                setInterval(10s)
        │                   │
        │              flushBuffer()
        │                   ├─ SQLite: UPSERT count + recentCount
        │                   ├─ Trie: re-insert with actual DB count
        │                   └─ Cache: invalidate only affected prefix keys
        │
        ├─ GET /trending  →  SQLite ORDER BY recentCount DESC LIMIT 10
        └─ GET /metrics   →  in-memory counters

Startup sequence:
  initDB() → loadDataset() → [COMMIT] → loadTrie() → server ready
```

---

## 🧠 Design Decisions

### 1. Primary Data Store — SQLite

**Why SQLite?**

SQLite was chosen as the primary persistent store for this assignment because:

- **Zero setup** — no separate server process, no installation beyond the npm package. The DB is a single file (`search.db`).
- **ACID transactions** — supports `BEGIN TRANSACTION / COMMIT` which we use to make bulk inserts fast (103K rows in ~5 seconds instead of ~60 seconds).
- **SQL expressiveness** — `INSERT OR IGNORE` and `ON CONFLICT DO UPDATE` handle upserts cleanly, which is exactly what the batch writer needs.
- **Sufficient for demo scale** — at 100K–200K queries, SQLite handles reads in under 1ms with proper indexing. No need for a heavier DB like PostgreSQL for this scale.

**Schema:**
```sql
CREATE TABLE queries (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  query      TEXT UNIQUE,
  count      INTEGER DEFAULT 0,     -- all-time searches
  recentCount INTEGER DEFAULT 0,   -- recent searches (for trending)
  updatedAt  INTEGER DEFAULT 0     -- epoch ms of last update
);
```

**Trade-off:** SQLite is not suitable for high-concurrency write workloads (it uses file-level locking). For a production system, this would be replaced with PostgreSQL or Cassandra. For this assignment, writes are batched and infrequent, making SQLite perfectly adequate.

---

### 2. In-Memory Trie (Primary Suggestion Engine)

**Why a Trie?**

The suggestion API must respond in milliseconds for every keystroke. Querying SQLite with `LIKE 'prefix%'` on every keypress would be too slow (full table scan or index scan on 100K rows).

A **Trie (prefix tree)** is the ideal data structure here:

- `insert(query, count)` — O(L) where L = query length
- `searchPrefix(prefix)` — O(L + N) where N = number of matching nodes
- All matching queries for a prefix are found via DFS traversal

**Structure of each TrieNode:**
```
TrieNode {
  children:    { 's': TrieNode, 'q': TrieNode, ... }
  isEnd:       true/false
  query:       "sql"
  count:       295409      ← all-time count
  recentCount: 12          ← recent batch count
}
```

The entire trie is loaded into memory at startup from SQLite. With 103K queries, the trie uses approximately 50–100MB of RAM, which is acceptable.

**Trade-off:** The trie is rebuilt from scratch on each restart. For very large datasets (millions of queries), a persistent trie or an Elasticsearch index would be more appropriate.

---

### 3. Distributed Cache with Consistent Hashing

**Why Caching?**

Even though the trie is fast, caching eliminates redundant computation for repeated prefix lookups. If 1000 users type "iph" within 10 minutes, only the first request does the DFS traversal — all subsequent ones are served from cache in O(1).

**Why Consistent Hashing?**

A simple hash like `hash(key) % N` is fragile — if the number of nodes N changes (node added or removed), almost every key gets remapped to a different node, invalidating the entire cache.

**Consistent hashing** maps both nodes and keys onto a fixed-size circular ring (0 to 2³²). To find the responsible node for a key, you hash the key and walk clockwise on the ring to the first node you encounter.

```
Ring (sorted by MD5 hash):

  0 ────── nodeB ──────── nodeA ──────── nodeC ──── 2³²
                ↑                  ↑
           "iphone" maps       "sql" maps
            to nodeB            to nodeC
```

**Our implementation:**
- 3 logical nodes: `nodeA`, `nodeB`, `nodeC`
- Hash function: MD5 (first 8 hex chars → 32-bit integer)
- `getNode(prefix)` → walks the sorted ring → returns the responsible node
- Same prefix always maps to the same node, every time

**Result:** The `/suggest` response includes `"node": "nodeC"` so you can see exactly which node served each request.

**Trade-off:** We use only 3 real nodes without virtual nodes (replicas). In production, each physical node would have 100–200 virtual positions on the ring for more uniform key distribution. With 3 nodes, key distribution may be slightly uneven depending on MD5 hash values.

---

### 4. Cache Storage — In-Memory Maps with TTL

Each cache node is a JavaScript `Map`:

```js
cacheNodes = {
  nodeA: Map { "iph" → { value: [...], expiresAt: timestamp } },
  nodeB: Map { "java" → { value: [...], expiresAt: timestamp } },
  nodeC: Map { "sql"  → { value: [...], expiresAt: timestamp } }
}
```

- **TTL = 10 minutes** per entry. If a cached entry is older than 10 minutes, it's evicted on the next read.
- **No background sweeper** — eviction is lazy (checked on `getCache()`). This is simple and avoids a background loop.

**Cache invalidation strategy:**

When the batch writer flushes (e.g., query `"sql"` was searched 5 times), we don't wipe the entire cache. Instead, we only delete the keys for all prefixes of `"sql"`:

```
invalidate: "s", "sq", "sql"
```

Each prefix is hashed to its node and deleted specifically from that node's Map. This keeps cache entries for unrelated prefixes (like `"iphone"`) intact.

**Trade-off:** In-memory cache is lost on server restart. For production, Redis would be used as a persistent, distributed cache.

---

### 5. Recency-Aware Ranking (Trending Searches)

**Basic ranking:** sort by `count` (all-time searches). This gives stable results but ignores recent trends.

**Enhanced ranking formula:**
```
score = count × 0.7 + recentCount × 0.3
```

- `count` — cumulative all-time search frequency (70% weight)
- `recentCount` — searches recorded in recent batch flushes (30% weight)

This means a query that has been searched many times historically will rank high, but a currently trending query (many recent searches) gets a boost even if its all-time count is lower.

**How recentCount is tracked:**

Every search is added to an in-memory buffer. When the batch flushes (every 10 seconds), the `recentCount` column in SQLite is incremented by the batch delta. The trie node is also updated with the latest values from the DB.

**Preventing permanent over-ranking:**

`recentCount` accumulates over time without decay in the current implementation. In a production system, this would be addressed by:
- A periodic cron job that multiplies `recentCount` by a decay factor (e.g., `× 0.9` per hour)
- Or a time-windowed table that only counts searches in the last 24 hours

For this assignment, the `updatedAt` column is stored and can be used to weight recency in a more sophisticated formula.

**How the cache is updated:** When rankings change (batch flush), cache entries for all affected prefixes are invalidated (deleted). The next request for that prefix fetches fresh results from the trie with updated counts.

---

### 6. Batch Writes

**The problem:** If every search submission triggers a direct SQLite write, a high-traffic system would overwhelm the database with individual UPDATE statements.

**Our solution — in-memory write buffer:**

```
User searches "sql" 20 times in 10 seconds
↓
addToBuffer("sql") called 20 times
↓
buffer = { "sql": 20 }   ← aggregated in memory
↓
After 10 seconds: flushBuffer()
↓
1 DB write: UPDATE queries SET count = count + 20, recentCount = recentCount + 20
↓
20 individual writes reduced to 1
```

**How it works:**
1. `POST /search` calls `addToBuffer(query)` — synchronous, O(1)
2. A `setInterval` fires every 10 seconds
3. All buffered queries are flushed in a single pass
4. The buffer is cleared after flush

**Write reduction evidence** (from `/metrics`):
- 50 searches in 10 seconds → `dbWrites: 1` (not 50)

**Failure trade-off:**

If the server crashes before the 10-second flush, buffered searches are **lost** — they never reach SQLite or the trie. This is an intentional trade-off:

| Approach | Durability | Write Load |
|----------|------------|------------|
| Write every search to DB | 100% (no data loss) | High (1 write per search) |
| Batch write every 10s | ~95% (up to 10s of searches lost on crash) | Low (1 write per batch) |
| Write-ahead log (WAL) | 100% | Medium |

For a search typeahead system, losing a few counts during a crash is acceptable — a query's popularity being off by a small amount doesn't break the user experience. In production, Kafka or a write-ahead log would be used for durability with high throughput.

---

### 7. Dataset

**Source:** Synthetically generated using `generate_dataset.js`

**Size:** 103,620 unique queries

**Categories:** Tech (JavaScript, Python, React...), E-commerce (iPhone, Samsung...), Entertainment (Netflix, Cricket...), Health (Diet, Yoga...), Food, Travel, Finance, News

**Count distribution:** Zipf law — top queries have millions of searches, long-tail queries have tens. This matches real-world search frequency distributions where a small number of queries account for the majority of traffic.

```
Rank 1  (javascript):   ~4,300,000 searches
Rank 10 (css):          ~430,000 searches
Rank 100 (mongoose):    ~43,000 searches
Rank 1000:              ~4,300 searches
Rank 10000:             ~430 searches
Rank 100000:            ~43 searches
```

---

## 📊 Performance

Run the backend and visit `http://localhost:5000/metrics` for live numbers.

| Metric | Expected Value |
|--------|---------------|
| Cache hit rate | 70–90% (after warm-up) |
| p95 suggestion latency (cache hit) | < 2ms |
| p95 suggestion latency (trie miss) | 5–20ms |
| DB writes per 50 searches | 1–5 (batched) |
| Trie load time (103K queries) | ~500ms |
| Dataset first-load time | ~5 seconds |
| Subsequent startup time | ~1 second |

---

## 🔑 Key Design Principles Summary

| Principle | How it's implemented |
|-----------|---------------------|
| **Low latency reads** | In-memory Trie + distributed cache. DB is never hit for suggestions on cache hit |
| **Distributed caching** | Consistent hashing ring routes each prefix to a fixed cache node |
| **Cache consistency** | TTL (10 min) + targeted invalidation on batch flush |
| **Write efficiency** | In-memory buffer aggregates searches; periodic flush reduces DB writes by 10–50× |
| **Recency awareness** | `recentCount` column + weighted score formula (70% historical, 30% recent) |
| **Graceful degradation** | Cache miss → Trie hit. Trie miss → empty results (no crash) |
| **Fast startup** | Skip CSV load if DB already populated; load trie after DB commit confirmed |

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | React 19 + Vite | Fast HMR, component model, hooks for debounce |
| HTTP | Axios | Promise-based, clean interceptors |
| Backend | Node.js + Express | Non-blocking I/O suits high-concurrency reads |
| Database | SQLite (sqlite3) | Zero-config, ACID, sufficient for 100K queries |
| Cache | In-memory JS Maps | Nanosecond access, no network hop |
| Hashing | Node.js crypto (MD5) | Built-in, deterministic, uniform distribution |
| Dataset | Custom generator | Zipf-distributed, 8 realistic categories |
