import { useEffect, useState, useCallback } from "react";
import SearchBox from "./components/SearchBox";
import Trending from "./components/Trending";
import API from "./services/api";
import "./App.css";

function App() {
  const [trends, setTrends] = useState([]);

  const fetchTrending = useCallback(() => {
    API.get("/trending")
      .then((res) => setTrends(res.data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchTrending();
  }, [fetchTrending]);

  return (
    <div className="page">
      <header className="header">
        <h1>Search Typeahead</h1>
        <p>Distributed cache · Consistent hashing · Batch writes</p>
      </header>

      <SearchBox onSearch={fetchTrending} />

      <Trending trends={trends} onSelect={(q) => {
        // clicking a trending item fires a search for it
        API.post("/search", { query: q }).then(fetchTrending).catch(console.error);
      }} />
    </div>
  );
}

export default App;