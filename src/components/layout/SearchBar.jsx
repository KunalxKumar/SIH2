import { useState } from "react";
import { SearchNormal1, CloseCircle, Location } from "iconsax-react";
import { searchLocations } from "../../services/locationService";

export function SearchBar({ onSelectLocation }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const locationsFound = await searchLocations(query);
      setResults(locationsFound);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function clearSearch() {
    setQuery("");
    setResults([]);
  }

  function handleSelect(loc) {
    onSelectLocation(loc);
    setQuery("");
    setResults([]);
  }

  return (
    <div className="search-wrap">
      {/* SEARCH FORM */}
      <form className="search" onSubmit={submit}>
        <SearchNormal1 size={18} variant="TwoTone" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search city, district or location..."
        />
        {query && (
          <button
            type="button"
            className="clear"
            onClick={clearSearch}
            aria-label="Clear search"
          >
            <CloseCircle size={16} variant="TwoTone" />
          </button>
        )}
        <button className="search-go">
          {loading ? "..." : "Search"}
        </button>
      </form>

      {/* SEARCH RESULTS */}
      {results.length > 0 && (
        <div className="results">
          {results.map((loc, index) => (
            <button
              key={index}
              onClick={() => handleSelect(loc)}
            >
              <Location size={16} variant="TwoTone" />
              <span>
                <strong>{loc.name}</strong>
                <small>{loc.displayName}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
