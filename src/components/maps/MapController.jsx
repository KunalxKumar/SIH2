import { useEffect } from "react";
import { useMap } from "react-leaflet";

export function MapController({ position }) {
  const map = useMap();

  useEffect(() => {
    map.flyTo(position, 11, {
      duration: 0.8,
    });
  }, [position, map]);

  return null;
}
