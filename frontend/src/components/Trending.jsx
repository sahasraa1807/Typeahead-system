function Trending({ trends, onSelect }) {
  if (!trends.length) return null;

  return (
    <section className="trending-section">
      <h2>🔥 Trending Searches</h2>
      <div className="trending-grid">
        {trends.map((item, index) => (
          <div
            key={item.query}
            className="trend-item"
            onClick={() => onSelect && onSelect(item.query)}
          >
            <span className="trend-rank">#{index + 1}</span>
            <span className="trend-query">{item.query}</span>
            <span className="trend-count">{(item.recentCount || item.count || 0).toLocaleString()} recent</span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Trending;