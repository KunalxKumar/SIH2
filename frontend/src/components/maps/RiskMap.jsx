'use client';
import { useEffect, useRef, useSyncExternalStore } from "react";
import 'leaflet/dist/leaflet.css';
import { fetchRiskMapGeoJSON } from "../../lib/api";

const emptySubscribe = () => () => {};

export function RiskMap({ location, risks: _risks = [], large = false }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  useEffect(() => {
    if (!mounted || !mapContainerRef.current || typeof window === "undefined") return;

    let isSubscribed = true;

    async function initMap() {
      const L = (await import("leaflet")).default;

      // Clean up existing map instance if any
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      if (!mapContainerRef.current) return;

      const lat = location?.lat || 30.3165;
      const lon = location?.lon || 78.0322;

      const map = L.map(mapContainerRef.current, {
        center: [lat, lon],
        zoom: large ? 9 : 10,
        zoomControl: false,
        attributionControl: false,
      });

      L.control.zoom({ position: "bottomright" }).addTo(map);

      // CartoDB Dark Matter basemap
      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 19,
        subdomains: "abcd",
      }).addTo(map);

      // Fetch live GeoJSON from backend
      try {
        const geojson = await fetchRiskMapGeoJSON("all", false);
        if (isSubscribed && geojson && geojson.features && geojson.features.length > 0) {
          const geoLayer = L.geoJSON(geojson, {
            style: (feature) => {
              const sev = feature?.properties?.severity || "info";
              const colors = {
                critical: { fill: "#ef4444", color: "#b91c1c", opacity: 0.35 },
                warning: { fill: "#f97316", color: "#c2410c", opacity: 0.30 },
                watch: { fill: "#eab308", color: "#a16207", opacity: 0.25 },
                info: { fill: "#10b981", color: "#047857", opacity: 0.18 },
              };
              const c = colors[sev] || colors.info;
              return {
                fillColor: c.fill,
                fillOpacity: c.opacity,
                color: c.color,
                weight: 1.5,
              };
            },
            onEachFeature: (feature, layer) => {
              const props = feature.properties || {};
              layer.bindTooltip(
                `<strong>${props.district}</strong>: ${props.hazard_type} (${Math.round((props.probability || 0) * 100)}%)`,
                { direction: "top", opacity: 0.9 }
              );
            },
          });
          geoLayer.addTo(map);
        }
      } catch (e) {
        console.warn("[RiskMap Preview] GeoJSON notice:", e);
      }

      // Add Current Location Pulse Marker
      const pulseIcon = L.divIcon({
        className: "location-marker",
        html: "<span style='display:block;width:16px;height:16px;background:#38bdf8;border:2px solid #fff;border-radius:50%;box-shadow:0 0 10px #38bdf8;'></span>",
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      const marker = L.marker([lat, lon], { icon: pulseIcon }).addTo(map);
      marker.bindPopup(`<strong>${location?.name || "Location"}</strong><br/>Lat: ${lat.toFixed(4)}, Lon: ${lon.toFixed(4)}`);

      mapInstanceRef.current = map;
    }

    initMap();

    return () => {
      isSubscribed = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mounted, location?.lat, location?.lon, location?.name, large]);

  return (
    <div className={`map-shell ${large ? "large-map" : ""}`} style={{ width: "100%", height: large ? "560px" : "380px", position: "relative" }}>
      <div
        ref={mapContainerRef}
        className="map-container"
        style={{ width: "100%", height: "100%", borderRadius: "12px", overflow: "hidden" }}
      />
      <div className="map-legend">
        <span><i className="dot low" /> Low</span>
        <span><i className="dot moderate" /> Moderate</span>
        <span><i className="dot high" /> High</span>
        <span><i className="dot critical" style={{ background: "#ef4444", display: "inline-block", width: "8px", height: "8px", borderRadius: "50%" }} /> Critical</span>
      </div>
    </div>
  );
}
