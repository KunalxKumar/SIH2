/**
 * Navigation configuration.
 * Defines sidebar groups and items with semantic meaning.
 */

export const NAV_GROUPS = [
  {
    title: "MONITOR",
    items: [
      { id: "overview", label: "Overview" },
      { id: "risk", label: "Risk Map" },
      { id: "alerts", label: "Alerts" },
    ],
  },
  {
    title: "ANALYZE",
    items: [
      { id: "agriculture", label: "Agriculture" },
      { id: "ai", label: "AI Advisor" },
      { id: "climate", label: "Climate" },
    ],
  },
];
