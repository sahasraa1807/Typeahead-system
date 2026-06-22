import { useState, useEffect, useRef } from "react";
import API from "../services/api";
import Suggestions from "./Suggestions";

function SearchBox({ onSearch }) {
  const [query, setQuery]           = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [source, setSource]         = useState("");   // "CACHE" | "TRIE"
  const [node, setNode]             = useState("");
  const [message, setMessage]       = useState("");
  const [msgType, setMsgType]       = useState("");   // "success" | "error"
  const [loading, setLoading]       = useState(false);
  const [open, setOpen]             = useState(false);
  const wrapperRef = useRef(null);

  // debounced fetch
  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      API.get(`/suggest?q=${encodeURIComponent(query.trim())}`)
        .then((res) => {
          setSuggestions(res.data.suggestions || []);
          setSource(res.data.source || "");
          setNode(res.data.node || "");
          setSelectedIndex(-1);
          setOpen(true);
        })
        .catch(() => {
          setSuggestions([]);
          setOpen(false);
        })
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // close dropdown when clicking outside
  useEffect(() => {
    function handleClick(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function submitSearch(searchTerm = query) {
    if (!searchTerm.trim()) return;
    setOpen(false);
    try {
      const res = await API.post("/search", { query: searchTerm.trim() });
      setMessage(`✓ ${res.data.message}: "${searchTerm}"`);
      setMsgType("success");
      if (onSearch) onSearch();          // refresh trending
    } catch {
      setMessage("Search failed. Please try again.");
      setMsgType("error");
    }
    setTimeout(() => setMessage(""), 4000);
  }

  function handleKeyDown(e) {
    if (!open) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((p) => Math.min(p + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((p) => Math.max(p - 1, 0));
    } else if (e.key === "Enter") {
      if (selectedIndex >= 0) {
        const selected = suggestions[selectedIndex].query;
        setQuery(selected);
        submitSearch(selected);
      } else {
        submitSearch();
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function handleSelect(q) {
    setQuery(q);
    submitSearch(q);
  }

  return (
    <div ref={wrapperRef} className="search-wrapper">
      <div className="search-row">
        <input
          id="search-input"
          className="search-input"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setMessage(""); }}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder="Search anything…"
          autoComplete="off"
        />
        <button id="search-btn" className="search-btn" onClick={() => submitSearch()}>
          Search
        </button>
      </div>

      {/* suggestions dropdown */}
      {(loading || (open && suggestions.length > 0)) && (
        <div className="suggestions-dropdown">
          {source && (
            <div style={{ padding: "6px 14px 0" }}>
              <span className={`source-badge ${source === "CACHE" ? "cache" : "trie"}`}>
                {source === "CACHE" ? `⚡ Cache Hit · ${node}` : `🔍 Trie · ${node}`}
              </span>
            </div>
          )}
          {loading ? (
            <div className="dropdown-status">Loading…</div>
          ) : (
            <Suggestions
              suggestions={suggestions}
              selectedIndex={selectedIndex}
              onSelect={handleSelect}
            />
          )}
        </div>
      )}

      {/* result message */}
      {message && (
        <div className={`search-result ${msgType}`}>{message}</div>
      )}
    </div>
  );
}

export default SearchBox;