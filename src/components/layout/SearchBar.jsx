import { useEffect, useState, useRef } from "react";
import { SearchNormal1, CloseCircle, Location, ArrowRight3 } from "iconsax-react";
import { searchLocations } from "../../services/locationService";

const pages = [
  { id: "overview", label: "Overview", group: "Pages" },
  { id: "risk", label: "Risk Map", group: "Pages" },
  { id: "alerts", label: "Alerts", group: "Pages" },
  { id: "agriculture", label: "Agriculture", group: "Pages" },
  { id: "climate", label: "Climate", group: "Pages" },
  { id: "ai", label: "AI Advisor", group: "Pages" }
];

const riskAreas = [
  { id: "risk", label: "Landslide risk", group: "Risk Areas" },
  { id: "risk", label: "Flood risk", group: "Risk Areas" },
  { id: "risk", label: "Extreme rain", group: "Risk Areas" },
  { id: "risk", label: "Storm activity", group: "Risk Areas" }
];

const defaultLocations = [
  { name: "Dehradun", region: "Uttarakhand", lat: 30.3165, lon: 78.0322, displayName: "Dehradun, Uttarakhand, India" },
  { name: "Mussoorie", region: "Uttarakhand", lat: 30.4598, lon: 78.0644, displayName: "Mussoorie, Uttarakhand, India" },
  { name: "Rishikesh", region: "Uttarakhand", lat: 30.0869, lon: 78.2676, displayName: "Rishikesh, Uttarakhand, India" },
  { name: "Shimla", region: "Himachal Pradesh", lat: 31.1048, lon: 77.1734, displayName: "Shimla, Himachal Pradesh, India" },
  { name: "Delhi", region: "Delhi", lat: 28.6139, lon: 77.2090, displayName: "Delhi, India" },
  { name: "Mumbai", region: "Maharashtra", lat: 19.0760, lon: 72.8777, displayName: "Mumbai, Maharashtra, India" }
];

export function SearchBar({ onSelectLocation, onSelectPage }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const debounceTimer = useRef(null);

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    function handleShortcut(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Live debounced search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const locationsFound = await searchLocations(trimmed);
        setResults(locationsFound);
      } catch {
        const matched = defaultLocations.filter(
          (loc) =>
            loc.name.toLowerCase().includes(trimmed.toLowerCase()) ||
            loc.displayName.toLowerCase().includes(trimmed.toLowerCase())
        );
        setResults(matched);
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [query]);

  // Filtered navigation & risk area matches
  const matchedPages = pages.filter((p) =>
    !query.trim() || p.label.toLowerCase().includes(query.toLowerCase())
  );
  const matchedRiskAreas = riskAreas.filter((r) =>
    !query.trim() || r.label.toLowerCase().includes(query.toLowerCase())
  );

  const displayedLocations = results.length > 0 
    ? results 
    : (query.trim().length === 0 ? defaultLocations : []);

  // Flatten items for keyboard arrow navigation
  const allSelectableItems = [
    ...displayedLocations.map((loc) => ({ type: "location", data: loc })),
    ...matchedPages.map((pg) => ({ type: "page", data: pg })),
    ...matchedRiskAreas.map((ra) => ({ type: "risk", data: ra }))
  ];

  function handleSelectLocation(loc) {
    onSelectLocation(loc);
    setQuery("");
    setResults([]);
    setIsOpen(false);
    inputRef.current?.blur();
  }

  function handleSelectPage(pageId) {
    onSelectPage(pageId);
    setQuery("");
    setResults([]);
    setIsOpen(false);
    inputRef.current?.blur();
  }

  function handleKeyDown(event) {
    if (!isOpen) {
      if (event.key === "ArrowDown" || event.key === "Enter") {
        setIsOpen(true);
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (allSelectableItems.length || 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + (allSelectableItems.length || 1)) % (allSelectableItems.length || 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const currentItem = allSelectableItems[selectedIndex];
      if (currentItem) {
        if (currentItem.type === "location") handleSelectLocation(currentItem.data);
        else if (currentItem.type === "page") handleSelectPage(currentItem.data.id);
        else if (currentItem.type === "risk") handleSelectPage("risk");
      }
    } else if (event.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  }

  return (
    <div className="search-wrap" ref={containerRef}>
      {/* SEARCH FORM INPUT */}
      <form
        className={`search ${isOpen ? "search-active" : ""}`}
        onSubmit={(e) => {
          e.preventDefault();
          const currentItem = allSelectableItems[selectedIndex];
          if (currentItem) {
            if (currentItem.type === "location") handleSelectLocation(currentItem.data);
            else if (currentItem.type === "page") handleSelectPage(currentItem.data.id);
            else if (currentItem.type === "risk") handleSelectPage("risk");
          }
        }}
      >
        <button
          type="button"
          className="search-icon-btn"
          onClick={() => {
            setIsOpen(true);
            inputRef.current?.focus();
          }}
          aria-label="Search"
        >
          <SearchNormal1 size={18} variant="TwoTone" />
        </button>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
            setSelectedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search city, district, pages or coordinates..."
          aria-label="Search city, district, pages or coordinates"
          autoComplete="off"
          spellCheck="false"
        />

        {loading && <span className="search-spinner" />}

        {query && (
          <button
            type="button"
            className="clear"
            onClick={() => {
              setQuery("");
              setResults([]);
              setIsOpen(false);
            }}
            aria-label="Clear search"
          >
            <CloseCircle size={16} variant="TwoTone" />
          </button>
        )}

        <kbd
          onClick={() => {
            setIsOpen(true);
            inputRef.current?.focus();
          }}
        >
          Ctrl K
        </kbd>
      </form>

      {/* DROPDOWN MENU */}
      {isOpen && (
        <div className="search-dropdown-menu">
          {displayedLocations.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">
                {results.length > 0 ? "SEARCH RESULTS" : "POPULAR LOCATIONS"}
              </div>
              {displayedLocations.map((loc, idx) => {
                const isSelected = selectedIndex === idx;
                return (
                  <button
                    key={`${loc.name}-${idx}`}
                    type="button"
                    className={`search-result-item ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelectLocation(loc)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                  >
                    <Location size={16} variant="TwoTone" className="search-item-icon" />
                    <div className="search-item-text">
                      <span className="search-item-title">{loc.name}</span>
                      <span className="search-item-sub">{loc.displayName || loc.region}</span>
                    </div>
                    {isSelected && <ArrowRight3 size={14} className="search-item-arrow" />}
                  </button>
                );
              })}
            </div>
          )}

          {matchedPages.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">PAGES & NAVIGATION</div>
              {matchedPages.map((pg, idx) => {
                const globalIdx = displayedLocations.length + idx;
                const isSelected = selectedIndex === globalIdx;
                return (
                  <button
                    key={pg.id}
                    type="button"
                    className={`search-result-item ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelectPage(pg.id)}
                    onMouseEnter={() => setSelectedIndex(globalIdx)}
                  >
                    <SearchNormal1 size={15} variant="TwoTone" className="search-item-icon" />
                    <div className="search-item-text">
                      <span className="search-item-title">{pg.label}</span>
                    </div>
                    {isSelected && <ArrowRight3 size={14} className="search-item-arrow" />}
                  </button>
                );
              })}
            </div>
          )}

          {matchedRiskAreas.length > 0 && (
            <div className="search-group">
              <div className="search-group-title">HAZARD RISK MAPS</div>
              {matchedRiskAreas.map((ra, idx) => {
                const globalIdx = displayedLocations.length + matchedPages.length + idx;
                const isSelected = selectedIndex === globalIdx;
                return (
                  <button
                    key={`${ra.label}-${idx}`}
                    type="button"
                    className={`search-result-item ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelectPage("risk")}
                    onMouseEnter={() => setSelectedIndex(globalIdx)}
                  >
                    <SearchNormal1 size={15} variant="TwoTone" className="search-item-icon" />
                    <div className="search-item-text">
                      <span className="search-item-title">{ra.label}</span>
                    </div>
                    {isSelected && <ArrowRight3 size={14} className="search-item-arrow" />}
                  </button>
                );
              })}
            </div>
          )}

          {!loading && query.trim() && displayedLocations.length === 0 && matchedPages.length === 0 && matchedRiskAreas.length === 0 && (
            <div className="search-empty">
              No matching locations or pages found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
