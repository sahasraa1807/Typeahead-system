function Suggestions({ suggestions, selectedIndex, onSelect }) {
  if (!suggestions.length) return null;

  return (
    <ul>
      {suggestions.map((item, index) => (
        <li
          key={item.query}
          className={`suggestion-item ${selectedIndex === index ? "active" : ""}`}
          onMouseDown={() => onSelect(item.query)}   // mousedown fires before onBlur
        >
          <span className="suggestion-query">{item.query}</span>
          <span className="suggestion-count">{item.count.toLocaleString()} searches</span>
        </li>
      ))}
    </ul>
  );
}

export default Suggestions;