import L from "leaflet";

export const markerIcon = L.divIcon({
  className: "location-marker",
  html: "<span></span>",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});
