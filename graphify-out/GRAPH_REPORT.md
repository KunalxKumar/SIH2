# Graph Report - .  (2026-09-02)

## Corpus Check
- Corpus is ~4,393 words - fits in a single context window. You may not need a graph.

## Summary
- 52 nodes · 42 edges · 12 communities (11 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 105 input · 120 output

## Community Hubs (Navigation)
- [[_COMMUNITY_PARTH React UI & Advisory Modules|PARTH React UI & Advisory Modules]]
- [[_COMMUNITY_Vite & Build Configurations|Vite & Build Configurations]]
- [[_COMMUNITY_Frontend Core Dependencies (React & Leaflet)|Frontend Core Dependencies (React & Leaflet)]]
- [[_COMMUNITY_Package Scripts & Workflows|Package Scripts & Workflows]]
- [[_COMMUNITY_Documentation & Web Entry|Documentation & Web Entry]]

## God Nodes (most connected - your core abstractions)
1. `scripts` - 4 edges
2. `private` - 1 edges
3. `dev` - 1 edges
4. `build` - 1 edges
5. `preview` - 1 edges
6. `leaflet` - 1 edges
7. `lucide-react` - 1 edges
8. `react` - 1 edges
9. `react-dom` - 1 edges
10. `react-leaflet` - 1 edges

## Surprising Connections (you probably didn't know these)
- None detected - all connections are within the same source files.

## Import Cycles
- None detected.

## Communities (12 total, 1 thin omitted)

### Community 0 - "PARTH React UI & Advisory Modules"
Cohesion: 0.08
Nodes (3): demo, locations, markerIcon

### Community 1 - "Vite & Build Configurations"
Cohesion: 0.25
Nodes (7): devDependencies, vite, @vitejs/plugin-react, name, private, type, version

### Community 2 - "Frontend Core Dependencies (React & Leaflet)"
Cohesion: 0.33
Nodes (6): dependencies, leaflet, lucide-react, react, react-dom, react-leaflet

### Community 3 - "Package Scripts & Workflows"
Cohesion: 0.50
Nodes (4): scripts, build, dev, preview

## Knowledge Gaps
- **17 isolated node(s):** `name`, `private`, `version`, `type`, `dev` (+12 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `dependencies` connect `Frontend Core Dependencies (React & Leaflet)` to `Vite & Build Configurations`?**
  _High betweenness centrality (0.055) - this node is a cross-community bridge._
- **Why does `scripts` connect `Package Scripts & Workflows` to `Vite & Build Configurations`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _17 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `PARTH React UI & Advisory Modules` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._