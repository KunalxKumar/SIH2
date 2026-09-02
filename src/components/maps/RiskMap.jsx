import { MapContainer, TileLayer, Marker, Popup, Circle } from "react-leaflet";
import { Map as MapIcon } from "lucide-react";
import { MapController } from "./MapController";
import { markerIcon } from "./mapConfig";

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
        />

        <Circle
          center={position}
          radius={isHighRisk ? 15000 : 9000}
          pathOptions={{
            color: isHighRisk ? "#b84c46" : "#b58b34",
            fillColor: isHighRisk ? "#d66a5e" : "#d9b65b",
            fillOpacity: 0.1,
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
        <MapIcon size={13} />
        GIS risk layer
      </div>
    </div>
  );
}
