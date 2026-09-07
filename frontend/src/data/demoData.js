import { Danger, Drop, CloudLightning, Wind2 } from "iconsax-react";

export const locations = {
  Dehradun: {
    name: "Dehradun",
    region: "Uttarakhand",
    lat: 30.3165,
    lon: 78.0322,
  },
  Mussoorie: {
    name: "Mussoorie",
    region: "Uttarakhand",
    lat: 30.4598,
    lon: 78.0644,
  },
  Rishikesh: {
    name: "Rishikesh",
    region: "Uttarakhand",
    lat: 30.0869,
    lon: 78.2676,
  },
};

export const demo = {
  weather: {
    temperature: 28,
    feelsLike: 29,
    rainfall: 72,
    rainfallAmount: 18,
    humidity: 82,
    wind: 14,
    pressure: 1006,
    visibility: 8.2,
  },
  risks: [
    {
      name: "Landslide",
      score: 82,
      level: "High",
      detail: "Slope and rainfall exposure",
      icon: Danger,
    },
    {
      name: "Flood",
      score: 54,
      level: "Moderate",
      detail: "Drainage and rainfall load",
      icon: Drop,
    },
    {
      name: "Extreme rain",
      score: 76,
      level: "High",
      detail: "Heavy rainfall window",
      icon: CloudLightning,
    },
    {
      name: "Storm",
      score: 22,
      level: "Low",
      detail: "No major storm signal",
      icon: Wind2,
    },
  ],
  alerts: [
    {
      level: "High",
      title: "Heavy rainfall expected",
      detail: "18–42 mm may fall during the next 3 hours.",
      time: "Next 3 hours",
    },
    {
      level: "Moderate",
      title: "Landslide risk elevated",
      detail: "Steep terrain may become unstable after sustained rainfall.",
      time: "Tonight",
    },
  ],
};

export const cropsData = [
  [
    "Rice",
    "Good",
    "Suitable if rainfall remains consistent and field drainage is maintained.",
  ],
  [
    "Maize",
    "Caution",
    "Avoid unnecessary field operations during the heavy rainfall window.",
  ],
  [
    "Vegetables",
    "Caution",
    "Protect seedlings from waterlogging and monitor fungal disease risk.",
  ],
];

export const climateMonths = [
  ["Jan", 32],
  ["Feb", 38],
  ["Mar", 44],
  ["Apr", 51],
  ["May", 62],
  ["Jun", 84],
  ["Jul", 92],
  ["Aug", 88],
  ["Sep", 69],
  ["Oct", 42],
  ["Nov", 27],
  ["Dec", 24],
];

export const climateMetrics = [
  [
    "Average rainfall",
    "1,920",
    "mm/yr",
    "+8% vs baseline",
  ],
  [
    "Rainfall extremes",
    "14",
    "days",
    "above 50 mm/day",
  ],
  [
    "Moisture trend",
    "+4.2",
    "%",
    "seasonal increase",
  ],
];
