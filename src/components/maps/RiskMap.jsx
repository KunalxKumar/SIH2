import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";

const markerIcon = L.divIcon({
  className: "location-marker",
  html: "<span></span>",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function MapController({ position }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(position, 11, { duration: 0.8 });
  }, [position, map]);
  return null;
}

export function RiskMap({ location, risks, large = false }) {
  const position = [location.lat, location.lon];
  const highestRisk = Math.max(...risks.map((risk) => risk.score));
  const isHighRisk = highestRisk > 70;

  return (
    <div className={`map-shell ${large ? "large-map" : ""}`}>
      <MapContainer
        center={position}
        zoom={11}
        scrollWheelZoom={true}
        className="map-container"
      >
        <MapController position={position} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <Circle
          center={position}
          radius={isHighRisk ? 15000 : 9000}
          pathOptions={{
            color: isHighRisk ? "var(--risk-high)" : "var(--risk-moderate)",
            fillColor: isHighRisk ? "var(--risk-high)" : "var(--risk-moderate)",
            fillOpacity: 0.16,
            weight: 2,
          }}
        />

        <Marker position={position} icon={markerIcon}>
          <Popup>
            <strong>{location.name}</strong>
            <br />
            Composite risk: {highestRisk}/100
          </Popup>
        </Marker>
      </MapContainer>

      {/* MAP LEGEND */}
      <div className="map-legend">
        <span>
          <i className="dot low" />
          Low
        </span>
        <span>
          <i className="dot moderate" />
          Moderate
        </span>
        <span>
          <i className="dot high" />
          High
        </span>
      </div>

    </div>
  );
}
