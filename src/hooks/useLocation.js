import { useState, useCallback } from "react";
import { getGPSLocation, reverseGeocode } from "../services/locationService";
import { locations, demo } from "../data/demoData";

export function useLocation(initialLocation = locations.Dehradun) {
  const [location, setLocation] = useState(initialLocation);
  const [data, setData] = useState(demo);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState(null);

  const updateLocation = useCallback((nextLocation) => {
    setLocation(nextLocation);
    setData((currentData) => ({
      ...currentData,
      weather: {
        ...currentData.weather,
        temperature:
          nextLocation.name === "Mussoorie"
            ? 20
            : nextLocation.name === "Rishikesh"
            ? 31
            : 28,
      },
    }));
  }, []);

  const useCurrentLocation = useCallback(async () => {
    setGpsLoading(true);
    setError(null);
    try {
      const coords = await getGPSLocation();
      const cityName = await reverseGeocode(coords.latitude, coords.longitude);
      updateLocation({
        name: cityName,
        region: "India",
        lat: coords.latitude,
        lon: coords.longitude,
      });
    } catch (err) {
      setError(err);
      alert(
        "Location access was unavailable. Please allow browser location permission and try again."
      );
    } finally {
      setGpsLoading(false);
    }
  }, [updateLocation]);

  return {
    location,
    setLocation,
    updateLocation,
    useCurrentLocation,
    gpsLoading,
    data,
    setData,
    error,
  };
}
