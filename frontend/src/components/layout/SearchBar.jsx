'use client';
import { useEffect, useState, useCallback } from "react";
import { Command } from "cmdk";
import { SearchNormal1, CloseCircle, Location } from "iconsax-react";
import { searchLocations } from "../../services/locationService";

const pages = [
  ["overview", "Overview"],
  ["risk", "Risk Map"],
  ["alerts", "Alerts"],
  ["agriculture", "Agriculture"],
  ["climate", "Climate"],
  ["ai", "AI Advisor"],
];

const riskAreas = ["Landslide risk", "Flood risk", "Extreme rain", "Storm activity"];

export function SearchBar({ onSelectLocation, onSelectPage }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const handleQueryChange = useCallback((val) => {
    setQuery(val);
    if (!val || val.trim().length < 2) {
      setResults([]);
      setLoading(false);
    }
  }, []);

  // Debounced live search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const locationsFound = await searchLocations(trimmed);
        if (active) {
          setResults(locationsFound);
        }
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  async function submit(event) {
    if (event) event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    try {
      const locationsFound = await searchLocations(trimmed);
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
    setOpen(false);
  }

  function selectPage(id) {
    onSelectPage(id);
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  return (
    <div className="search-wrap">
      {/* SEARCH FORM */}
      <form
        className="search"
        onSubmit={(event) => {
          setOpen(true);
          submit(event);
        }}
      >
        <SearchNormal1 size={18} variant="TwoTone" />
        <input
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => handleQueryChange(event.target.value)}
          placeholder="Search city, district or coordinates..."
          aria-label="Search city, district or coordinates"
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
        <kbd>Ctrl K</kbd>
      </form>

      <Command.Dialog open={open} onOpenChange={setOpen} label="Search WeatherGPT">
        <Command.Input
          value={query}
          onValueChange={handleQueryChange}
          onKeyDown={(event) => {
            if (event.key === "Enter" && results.length === 0 && query.trim()) {
              submit(event);
            }
          }}
          placeholder="Search locations, pages or risk areas..."
          autoFocus
        />
        <Command.List>
          {loading && <Command.Loading>Searching locations...</Command.Loading>}
          {!loading && query && results.length === 0 && (
            <Command.Empty>No locations found. Press Enter to search.</Command.Empty>
          )}
          {results.length > 0 && (
            <Command.Group heading="LOCATIONS">
              {results.map((loc, index) => (
                <Command.Item
                  key={`${loc.name}-${index}`}
                  value={`${loc.name} ${loc.displayName}`}
                  onSelect={() => handleSelect(loc)}
                >
                  <Location size={15} variant="TwoTone" />
                  <span>
                    <strong>{loc.name}</strong>
                    <small>{loc.displayName}</small>
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          <Command.Group heading="PAGES">
            {pages
              .filter(([, label]) => label.toLowerCase().includes(query.toLowerCase()))
              .map(([id, label]) => (
                <Command.Item key={id} value={label} onSelect={() => selectPage(id)}>
                  <SearchNormal1 size={15} variant="TwoTone" />
                  {label}
                </Command.Item>
              ))}
          </Command.Group>
          <Command.Group heading="RISK AREAS">
            {riskAreas
              .filter((label) => label.toLowerCase().includes(query.toLowerCase()))
              .map((label) => (
                <Command.Item key={label} value={label} onSelect={() => selectPage("risk")}>
                  <SearchNormal1 size={15} variant="TwoTone" />
                  {label}
                </Command.Item>
              ))}
          </Command.Group>
        </Command.List>
      </Command.Dialog>
    </div>
  );
}
