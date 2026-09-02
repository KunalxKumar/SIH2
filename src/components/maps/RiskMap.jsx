import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from "react-leaflet";
import L from "leaflet";
import { Global } from "iconsax-react";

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
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          subdomains="abcd"
          maxZoom={19}
        />

        <Circle
          center={position}
          radius={isHighRisk ? 15000 : 9000}
          pathOptions={{
            color: isHighRisk ? "#FF3B30" : "#FFCC00",
            fillColor: isHighRisk ? "#FF3B30" : "#FFCC00",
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

      {/* GIS LABEL */}
      <div className="map-badge">
        <Global size={14} variant="TwoTone" />
        GIS risk layer
      </div>
    </div>
  );
}
