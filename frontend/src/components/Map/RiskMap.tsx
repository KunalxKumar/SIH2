'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { fetchRiskMapGeoJSON, fetchCorridors, fetchCorridorAssessment } from '@/lib/api';
import { RiskMapFeature, DistrictInfo, CorridorRiskAssessment, Severity } from '@/lib/types';
import { UTTARAKHAND_DISTRICTS } from '@/lib/constants';
import {
  DETAILED_DISTRICT_BOUNDARIES,
  CHAR_DHAM_SHRINES,
  PANCH_PRAYAG,
  CRITICAL_HOTSPOTS,
  MOUNTAIN_RIVERS,
} from '@/lib/uttarakhand_gis';
import { DistrictDrawer } from './DistrictDrawer';
import { CorridorDrawer } from './CorridorDrawer';
import { LocationSearchBar } from './LocationSearchBar';
import type { Layer, LeafletMouseEvent, LatLngTuple } from 'leaflet';
import type { GeoJsonObject } from 'geojson';
import {
  Layers,
  Flame,
  CloudRain,
  MapPin,
  Compass,
  AlertTriangle,
  ChevronDown,
  Activity,
  Mountain,
  Route,
  Navigation,
} from 'lucide-react';

export interface MapFocusTarget {
  hazard?: string;
  hazard_type?: string;
  corridor_id?: string;
  type?: string;
  district?: string;
  name?: string;
  lat?: number;
  lon?: number;
  [key: string]: unknown;
}

interface RiskMapProps {
  onAskAboutDistrict: (districtName: string, hazard: string) => void;
  currentDistrict?: DistrictInfo;
  focusTarget?: MapFocusTarget | null;
}

type BasemapStyle = 'satellite' | 'topo' | 'dark' | 'osm';

export const RiskMap: React.FC<RiskMapProps> = ({
  onAskAboutDistrict,
  currentDistrict,
  focusTarget,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<import('leaflet').Map | null>(null);

  // Layer references for dynamic updates
  const basemapLayersRef = useRef<{ [key: string]: Layer[] }>({});
  const districtLayerRef = useRef<Layer | null>(null);
  const radarLayerRef = useRef<Layer | null>(null);
  const shrinesLayerGroupRef = useRef<import('leaflet').LayerGroup | null>(null);
  const riversLayerGroupRef = useRef<import('leaflet').LayerGroup | null>(null);
  const hotspotsLayerGroupRef = useRef<import('leaflet').LayerGroup | null>(null);
  const corridorsLayerGroupRef = useRef<import('leaflet').LayerGroup | null>(null);

  // States
  const [activeBasemap, setActiveBasemap] = useState<BasemapStyle>('satellite');
  const [hazardFilter, setHazardFilter] = useState<'all' | 'flood' | 'landslide'>('all');
  const [isSimulating, setIsSimulating] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<RiskMapFeature | null>(null);
  const [selectedCorridor, setSelectedCorridor] = useState<CorridorRiskAssessment | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Overlay Toggles
  const [showRadar, setShowRadar] = useState(true);
  const [showShrines, setShowShrines] = useState(true);
  const [showRivers, setShowRivers] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [showDistricts, setShowDistricts] = useState(true);
  const [showCorridors, setShowCorridors] = useState(true);

  // Selected Location from Quick-Jump
  const [selectedJumpTarget, setSelectedJumpTarget] = useState<string>('');
  const loadAllLayersRef = useRef<() => Promise<void>>(async () => {});

  // 1. Initialize Leaflet Map once
  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return;

    let isMounted = true;

    const initMap = async () => {
      const L = (await import('leaflet')).default;

      if (!leafletMapRef.current && mapContainerRef.current) {
        // Center on Uttarakhand Himalayas: Lat 30.3, Lon 79.1
        const map = L.map(mapContainerRef.current, {
          center: [30.3, 79.1],
          zoom: 8,
          minZoom: 6,
          maxZoom: 18,
          zoomControl: false,
          attributionControl: false,
        });

        L.control.zoom({ position: 'bottomright' }).addTo(map);

        const transparentPixel = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

        // Pre-create Basemaps with maxNativeZoom configured to prevent Esri 'Zoom level not supported' tiles
        // A) Satellite: Esri World Imagery (maxNativeZoom: 15 prevents "Zoom level not supported" in mountain regions) + Carto Labels
        const satBase = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          {
            maxNativeZoom: 15,
            maxZoom: 19,
            errorTileUrl: transparentPixel,
          }
        );
        const satLabels = L.tileLayer(
          'https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png',
          {
            subdomains: 'abcd',
            maxNativeZoom: 19,
            maxZoom: 19,
            errorTileUrl: transparentPixel,
          }
        );

        // B) Topographic Relief: Esri World Topo Map (maxNativeZoom: 14 prevents Esri zoom warnings)
        const topoBase = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
          {
            maxNativeZoom: 14,
            maxZoom: 19,
            errorTileUrl: transparentPixel,
          }
        );

        // C) Tactical Dark: CartoDB Dark Matter (native zoom up to 19 without any zoom warning tiles)
        const darkBase = L.tileLayer(
          'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
          {
            subdomains: 'abcd',
            maxNativeZoom: 19,
            maxZoom: 19,
            errorTileUrl: transparentPixel,
          }
        );

        // D) OpenStreetMap Standard
        const osmBase = L.tileLayer(
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            maxNativeZoom: 19,
            maxZoom: 19,
            errorTileUrl: transparentPixel,
          }
        );

        basemapLayersRef.current = {
          satellite: [satBase, satLabels],
          topo: [topoBase],
          dark: [darkBase],
          osm: [osmBase],
        };

        // Add default basemap (Satellite)
        satBase.addTo(map);
        satLabels.addTo(map);

        // Layer groups for toggles
        shrinesLayerGroupRef.current = L.layerGroup().addTo(map);
        riversLayerGroupRef.current = L.layerGroup().addTo(map);
        hotspotsLayerGroupRef.current = L.layerGroup().addTo(map);
        corridorsLayerGroupRef.current = L.layerGroup().addTo(map);

        leafletMapRef.current = map;
      }

      if (isMounted) {
        await loadAllLayersRef.current();
      }
    };

    initMap();

    return () => {
      isMounted = false;
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Switch Basemap Handler
  const handleBasemapChange = useCallback(
    (newBasemap: BasemapStyle) => {
      if (!leafletMapRef.current) return;
      const map = leafletMapRef.current;

      // Remove existing basemap layers
      Object.values(basemapLayersRef.current).forEach((layers) => {
        layers.forEach((layer) => {
          if (map.hasLayer(layer)) {
            map.removeLayer(layer);
          }
        });
      });

      // Add new basemap layers
      const targetLayers = basemapLayersRef.current[newBasemap] || [];
      targetLayers.forEach((layer) => layer.addTo(map));
      setActiveBasemap(newBasemap);
    },
    []
  );

  // Load / Reload District Risk Polygons with live Backend GeoJSON
  const loadDistrictPolygons = useCallback(async () => {
    if (!leafletMapRef.current) return;
    const L = (await import('leaflet')).default;
    const map = leafletMapRef.current;

    if (districtLayerRef.current) {
      map.removeLayer(districtLayerRef.current);
      districtLayerRef.current = null;
    }

    if (!showDistricts) return;

    try {
      let features: RiskMapFeature[] = [];
      try {
        const geojson = await fetchRiskMapGeoJSON(hazardFilter, isSimulating);
        if (geojson && geojson.features && geojson.features.length > 0) {
          features = geojson.features;
        }
      } catch (apiErr) {
        console.warn('[RiskMap] fetchRiskMapGeoJSON API notice, using fallback contours:', apiErr);
      }

      if (features.length === 0) {
        // Fallback to detailed local polygon array
        features = DETAILED_DISTRICT_BOUNDARIES.map((dist) => {
          const isCritical =
            isSimulating && (dist.name === 'Chamoli' || dist.name === 'Rudraprayag' || dist.name === 'Uttarkashi');
          const isWarning =
            isSimulating && (dist.name === 'Tehri Garhwal' || dist.name === 'Pauri Garhwal');
          const severity = isCritical ? 'critical' : isWarning ? 'warning' : 'info';
          const prob = isCritical ? 0.92 : isWarning ? 0.68 : 0.12;

          const hazardType =
            dist.name === 'Dehradun' || dist.name === 'Haridwar' || dist.name === 'Udham Singh Nagar'
              ? 'flood'
              : 'landslide';

          return {
            type: 'Feature',
            geometry: {
              type: 'Polygon',
              coordinates: [dist.polygon],
            },
            properties: {
              district: dist.name,
              hazard_type: hazardType,
              severity,
              probability: prob,
              confidence: isCritical ? 'very_high' : 'high',
              elevation: dist.elevation_range,
              advisory: isCritical
                ? `FLASH FLOOD & CLOUDBURST SURGE: Extreme runoff in ${dist.name}. Evacuate low-lying riverbanks immediately. Char Dham convoys halted.`
                : `Normal watershed condition in ${dist.name}. Telemetry within baseline thresholds.`,
            },
          };
        });
      }

      // Filter by hazard type if set
      const filteredFeatures = features.filter((f) => {
        if (hazardFilter === 'all') return true;
        return f.properties.hazard_type === hazardFilter;
      });

      const layer = L.geoJSON(
        { type: 'FeatureCollection', features: filteredFeatures } as unknown as GeoJsonObject,
        {
          style: (feature) => {
            const featProps = feature?.properties as { severity?: Severity } | undefined;
            const sev = featProps?.severity || 'info';
            const color =
              sev === 'critical'
                ? '#ef4444'
                : sev === 'warning'
                ? '#f97316'
                : sev === 'watch'
                ? '#eab308'
                : '#10b981';

            return {
              fillColor: color,
              fillOpacity: sev === 'critical' ? 0.55 : 0.28,
              color: color,
              weight: sev === 'critical' ? 3 : 1.8,
              dashArray: sev === 'critical' ? undefined : '4, 4',
            };
          },
          onEachFeature: (feature, geoJsonLayer: Layer) => {
            const riskFeature = feature as unknown as RiskMapFeature;
            geoJsonLayer.on({
              click: () => {
                setSelectedFeature(riskFeature);
              },
              mouseover: (e: LeafletMouseEvent) => {
                if ('setStyle' in e.target) {
                  (e.target as Layer & { setStyle: (style: Record<string, unknown>) => void }).setStyle({ fillOpacity: 0.75, weight: 3.5 });
                }
              },
              mouseout: (e: LeafletMouseEvent) => {
                layer.resetStyle(e.target);
              },
            });

            const p = riskFeature.properties;
            geoJsonLayer.bindTooltip(
              `<div style="padding: 4px 6px;">
                <div style="font-weight: 800; font-size: 0.85rem; color: #ffffff;">${p.district}</div>
                <div style="font-size: 0.72rem; color: #94a3b8;">${p.elevation}</div>
                <div style="font-size: 0.75rem; font-weight: 700; margin-top: 2px; color: ${
                  p.severity === 'critical' ? '#f87171' : p.severity === 'warning' ? '#fb923c' : '#34d399'
                };">
                  ${p.hazard_type.toUpperCase()}: ${Math.round(p.probability * 100)}% (${p.severity.toUpperCase()})
                </div>
              </div>`,
              {
                permanent: false,
                direction: 'center',
                className: 'glass-panel',
              }
            );
          },
        }
      ).addTo(map);

      districtLayerRef.current = layer;
    } catch (err) {
      console.error('Error rendering district boundaries:', err);
    }
  }, [hazardFilter, isSimulating, showDistricts]);

  // Load SafeRoute AI Corridors Layer
  const loadCorridors = useCallback(async () => {
    if (!leafletMapRef.current || !corridorsLayerGroupRef.current) return;
    const L = (await import('leaflet')).default;
    const group = corridorsLayerGroupRef.current;
    group.clearLayers();

    if (!showCorridors) return;

    try {
      const summaries = await fetchCorridors();
      for (const summary of summaries) {
        let assessment: CorridorRiskAssessment | null = null;
        try {
          assessment = await fetchCorridorAssessment(summary.corridor_id, isSimulating);
        } catch (fetchErr) {
          console.warn(`[RiskMap] Corridor fetch notice for ${summary.corridor_id}:`, fetchErr);
        }

        if (!assessment || !assessment.segments) continue;

        // Draw each milestone segment
        assessment.segments.forEach((seg) => {
          const latlngs: [number, number][] = seg.coordinates.map(([lon, lat]) => [lat, lon]);
          const segColor =
            seg.clearance_status === 'red'
              ? '#ef4444'
              : seg.clearance_status === 'orange'
              ? '#f97316'
              : seg.clearance_status === 'yellow'
              ? '#eab308'
              : '#10b981';

          // Background glow
          const glow = L.polyline(latlngs as LatLngTuple[], {
            color: segColor,
            weight: 9,
            opacity: 0.38,
          });
          glow.addTo(group);

          // Forefront highway line
          const line = L.polyline(latlngs as LatLngTuple[], {
            color: segColor,
            weight: 4,
            opacity: 0.95,
          });

          line.bindTooltip(
            `<div style="padding: 4px 6px;">
              <div style="font-weight: 800; color: #ffffff;">${summary.name} (${summary.highway_code})</div>
              <div style="font-size: 0.72rem; color: #cbd5e1;">${seg.from_point} → ${seg.to_point}</div>
              <div style="font-size: 0.72rem; font-weight: 700; color: ${segColor}; text-transform: uppercase;">
                ${seg.clearance_status} Clearance • ${seg.rainfall_24h_mm} mm rain
              </div>
            </div>`,
            { className: 'glass-panel', direction: 'top' }
          );

          line.on('click', () => setSelectedCorridor(assessment));
          glow.on('click', () => setSelectedCorridor(assessment));

          line.addTo(group);
        });

        // Milestone Start Marker
        const firstSeg = assessment.segments[0];
        if (firstSeg && firstSeg.coordinates.length > 0) {
          const [startLon, startLat] = firstSeg.coordinates[0];
          const isCrit = assessment.critical_segments_count > 0;
          const startIcon = L.divIcon({
            html: `<div style="background:${isCrit ? '#ef4444' : '#0284c7'};color:#fff;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;border:2px solid #fff;box-shadow:0 0 12px ${isCrit ? '#ef4444' : '#0284c7'};cursor:pointer;">🛣️</div>`,
            className: 'route-start-icon',
            iconSize: [24, 24],
            iconAnchor: [12, 12],
          });
          const startMarker = L.marker([startLat, startLon], { icon: startIcon });
          startMarker.bindTooltip(`<strong>${summary.name}</strong><br/>Click to inspect transit resilience`, {
            className: 'glass-panel',
            direction: 'top',
          });
          startMarker.on('click', () => setSelectedCorridor(assessment));
          startMarker.addTo(group);
        }
      }
    } catch (e) {
      console.warn('Error loading corridors:', e);
    }
  }, [showCorridors, isSimulating]);

  // Load Shrines Layer
  const loadShrines = useCallback(async () => {
    if (!leafletMapRef.current || !shrinesLayerGroupRef.current) return;
    const L = (await import('leaflet')).default;
    const group = shrinesLayerGroupRef.current;
    group.clearLayers();

    if (!showShrines) return;

    CHAR_DHAM_SHRINES.forEach((shrine) => {
      const isCritical = isSimulating && (shrine.id === 'kedarnath' || shrine.id === 'joshimath');

      const iconHtml = `
        <div style="
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: ${isCritical ? 'linear-gradient(135deg, #ef4444, #b91c1c)' : 'linear-gradient(135deg, #f59e0b, #d97706)'};
          border: 2px solid #ffffff;
          box-shadow: 0 0 16px ${isCritical ? 'rgba(239, 68, 68, 0.8)' : 'rgba(245, 158, 11, 0.6)'};
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 15px;
          cursor: pointer;
          transition: transform 0.2s;
        ">
          🕉️
        </div>
      `;

      const customIcon = L.divIcon({
        html: iconHtml,
        className: 'custom-shrine-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([shrine.lat, shrine.lon], { icon: customIcon });

      marker.bindTooltip(
        `<div style="padding: 4px 6px;">
          <div style="font-weight: 800; color: #f59e0b;">${shrine.name} (${shrine.hindi_name})</div>
          <div style="font-size: 0.72rem; color: #cbd5e1;">Elevation: <strong>${shrine.elevation}m</strong> • ${shrine.river}</div>
          <div style="font-size: 0.72rem; color: #94a3b8; margin-top: 2px;">Route: ${shrine.route}</div>
        </div>`,
        { className: 'glass-panel', direction: 'top' }
      );

      marker.on('click', () => {
        setSelectedFeature({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [shrine.lon, shrine.lat] },
          properties: {
            district: shrine.name,
            hazard_type: 'Pilgrimage Corridor',
            severity: isCritical ? 'critical' : 'warning',
            probability: isCritical ? 0.94 : 0.45,
            confidence: 'very_high',
            elevation: `${shrine.elevation} meters`,
            advisory: `${shrine.description} Active Route Alert: ${shrine.hazard_focus}.`,
          },
        });
      });

      marker.addTo(group);
    });
  }, [showShrines, isSimulating]);

  // Load Mountain Rivers Layer & Panch Prayag
  const loadRivers = useCallback(async () => {
    if (!leafletMapRef.current || !riversLayerGroupRef.current) return;
    const L = (await import('leaflet')).default;
    const group = riversLayerGroupRef.current;
    group.clearLayers();

    if (!showRivers) return;

    // 1. Draw River Polylines
    MOUNTAIN_RIVERS.forEach((river) => {
      const polyline = L.polyline(river.coordinates, {
        color: isSimulating ? '#38bdf8' : river.color,
        weight: isSimulating ? 4.5 : 3,
        opacity: 0.85,
        dashArray: undefined,
      });

      polyline.bindTooltip(
        `<strong>${river.name} (${river.hindi_name})</strong><br/><span style="font-size:0.75rem; color:#94a3b8;">${river.basin} • Stage Telemetry Safe</span>`,
        { className: 'glass-panel', direction: 'center' }
      );

      polyline.addTo(group);
    });

    // 2. Draw Panch Prayag Confluences
    PANCH_PRAYAG.forEach((prayag) => {
      const iconHtml = `
        <div style="
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #0284c7;
          border: 2px solid #ffffff;
          box-shadow: 0 0 12px rgba(56, 189, 248, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          color: #ffffff;
          font-weight: 800;
        ">
          🌊
        </div>
      `;

      const marker = L.marker([prayag.lat, prayag.lon], {
        icon: L.divIcon({ html: iconHtml, className: 'prayag-icon', iconSize: [22, 22], iconAnchor: [11, 11] }),
      });

      marker.bindTooltip(
        `<div style="padding: 2px 4px;">
          <div style="font-weight: 800; color: #38bdf8;">${prayag.name} (Holy Confluence)</div>
          <div style="font-size: 0.72rem; color: #cbd5e1;">${prayag.rivers}</div>
          <div style="font-size: 0.7rem; color: #94a3b8;">Altitude: ${prayag.elevation}m</div>
        </div>`,
        { className: 'glass-panel', direction: 'top' }
      );

      marker.addTo(group);
    });
  }, [showRivers, isSimulating]);

  // Load Critical Landslide Hotspots Layer
  const loadHotspots = useCallback(async () => {
    if (!leafletMapRef.current || !hotspotsLayerGroupRef.current) return;
    const L = (await import('leaflet')).default;
    const group = hotspotsLayerGroupRef.current;
    group.clearLayers();

    if (!showHotspots) return;

    CRITICAL_HOTSPOTS.forEach((hs) => {
      const isCritical = hs.severity === 'critical' || isSimulating;

      const iconHtml = `
        <div style="
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: ${isCritical ? 'linear-gradient(135deg, #ef4444, #991b1b)' : 'linear-gradient(135deg, #f97316, #c2410c)'};
          border: 2px solid #ffffff;
          box-shadow: 0 0 16px ${isCritical ? 'rgba(239, 68, 68, 0.9)' : 'rgba(249, 115, 22, 0.7)'};
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          cursor: pointer;
        ">
          ⚠️
        </div>
      `;

      const marker = L.marker([hs.lat, hs.lon], {
        icon: L.divIcon({ html: iconHtml, className: 'hotspot-icon', iconSize: [28, 28], iconAnchor: [14, 14] }),
      });

      marker.bindTooltip(
        `<div style="padding: 4px 6px;">
          <div style="font-weight: 800; color: ${isCritical ? '#f87171' : '#fb923c'};">${hs.name}</div>
          <div style="font-size: 0.72rem; color: #cbd5e1;">District: ${hs.district} • Route: ${hs.highway}</div>
          <div style="font-size: 0.72rem; color: #e2e8f0; margin-top: 2px;">${hs.description}</div>
        </div>`,
        { className: 'glass-panel', direction: 'top' }
      );

      marker.on('click', () => {
        setSelectedFeature({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [hs.lon, hs.lat] },
          properties: {
            district: `${hs.name} (${hs.district})`,
            hazard_type: hs.type.toUpperCase(),
            severity: isCritical ? 'critical' : 'warning',
            probability: isCritical ? 0.95 : 0.7,
            confidence: 'very_high',
            elevation: hs.highway,
            advisory: hs.description,
          },
        });
      });

      marker.addTo(group);
    });
  }, [showHotspots, isSimulating]);

  // Load Rain / Radar Layer from RainViewer API
  const loadRadar = useCallback(async () => {
    if (!leafletMapRef.current) return;
    const L = (await import('leaflet')).default;
    const map = leafletMapRef.current;

    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current);
      radarLayerRef.current = null;
    }

    if (!showRadar) return;

    try {
      const res = await fetch('https://api.rainviewer.com/public/weather-maps.json');
      if (res.ok) {
        const json = await res.json();
        const frames = json?.radar?.past;
        if (frames && frames.length > 0) {
          const latestFrame = frames[frames.length - 1];
          const host = json.host || 'https://tilecache.rainviewer.com';
          const radarUrl = `${host}${latestFrame.path}/256/{z}/{x}/{y}/2/1_1.png`;

          const radarLayer = L.tileLayer(radarUrl, {
            opacity: 0.65,
            zIndex: 500,
            maxNativeZoom: 11,
            maxZoom: 18,
            errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
          });

          radarLayer.addTo(map);
          radarLayerRef.current = radarLayer;
        }
      }
    } catch (e) {
      console.warn('Live radar tile fetch notice:', e);
    }
  }, [showRadar]);

  // Load all layers
  const loadAllLayers = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([
      loadDistrictPolygons(),
      loadCorridors(),
      loadShrines(),
      loadRivers(),
      loadHotspots(),
      loadRadar(),
    ]);
    setIsLoading(false);
  }, [loadDistrictPolygons, loadCorridors, loadShrines, loadRivers, loadHotspots, loadRadar]);

  useEffect(() => {
    loadAllLayersRef.current = loadAllLayers;
  }, [loadAllLayers]);

  // Trigger layer updates when controls change
  useEffect(() => {
    loadDistrictPolygons();
  }, [loadDistrictPolygons]);

  useEffect(() => {
    loadCorridors();
  }, [loadCorridors]);

  useEffect(() => {
    loadShrines();
  }, [loadShrines]);

  useEffect(() => {
    loadRivers();
  }, [loadRivers]);

  useEffect(() => {
    loadHotspots();
  }, [loadHotspots]);

  useEffect(() => {
    loadRadar();
  }, [loadRadar]);

  // Automatically fly to currentDistrict when selected/updated
  useEffect(() => {
    if (!leafletMapRef.current || !currentDistrict) return;
    leafletMapRef.current.flyTo([currentDistrict.lat, currentDistrict.lon], 10, { duration: 1.2 });
  }, [currentDistrict]);

  // Handle Quick-Jump FlyTo
  const handleFlyToLocation = (targetName: string) => {
    if (!leafletMapRef.current || !targetName) return;
    const map = leafletMapRef.current;
    setSelectedJumpTarget(targetName);

    // Check Highway Corridors
    if (targetName === 'badrinath_nh58') {
      map.flyTo([30.4, 79.1], 9, { duration: 1.4 });
      return;
    }
    if (targetName === 'kedarnath_nh107') {
      map.flyTo([30.5, 79.0], 10, { duration: 1.4 });
      return;
    }
    if (targetName === 'gangotri_nh34') {
      map.flyTo([30.7, 78.5], 9, { duration: 1.4 });
      return;
    }
    if (targetName === 'konkan_nh66') {
      map.flyTo([18.1, 73.4], 8, { duration: 1.4 });
      return;
    }

    // Check Shrines
    const shrine = CHAR_DHAM_SHRINES.find((s) => s.name === targetName);
    if (shrine) {
      map.flyTo([shrine.lat, shrine.lon], 11, { duration: 1.4 });
      return;
    }

    // Check Districts
    const dist = DETAILED_DISTRICT_BOUNDARIES.find((d) => d.name === targetName);
    if (dist) {
      map.flyTo([dist.lat, dist.lon], 10, { duration: 1.4 });
    }
  };

  // Handle cross-navigation focusTarget from Chat / Overview / Alerts
  useEffect(() => {
    if (!leafletMapRef.current || !focusTarget) return;
    const map = leafletMapRef.current;

    const animId = requestAnimationFrame(() => {
      if (focusTarget.hazard || focusTarget.hazard_type) {
        const h = String(focusTarget.hazard || focusTarget.hazard_type).toLowerCase();
        if (h.includes('landslide')) setHazardFilter('landslide');
        else if (h.includes('flood')) setHazardFilter('flood');
      }

      if (focusTarget.corridor_id || focusTarget.type === 'corridor') {
        const cId = focusTarget.corridor_id || 'badrinath_nh58';
        handleFlyToLocation(cId);
        fetchCorridorAssessment(cId, false)
          .then((corr) => {
            if (corr) setSelectedCorridor(corr);
          })
          .catch((e) => console.warn('Corridor fetch notice:', e));
        return;
      }

      const distName = focusTarget.district || focusTarget.name;
      if (distName) {
        handleFlyToLocation(distName);
        const distMatch = DETAILED_DISTRICT_BOUNDARIES.find(
          (d) => d.name.toLowerCase() === distName.toLowerCase() || distName.toLowerCase().includes(d.name.toLowerCase())
        );
        if (distMatch) {
          setSelectedFeature({
            type: 'Feature',
            properties: {
              district: distMatch.name,
              hazard_type: focusTarget.hazard || 'landslide',
              probability: 0.65,
              severity: 'watch',
              confidence: 'high',
              advisory: `GIS telemetry focused on ${distMatch.name} (${distMatch.elevation_range}). Active monitoring maintained across major water basins and transit cuttings.`,
              elevation: distMatch.elevation_range,
            },
            geometry: {
              type: 'Polygon',
              coordinates: [distMatch.polygon],
            },
          });
        }
        return;
      }

      if (focusTarget.lat && focusTarget.lon) {
        map.flyTo([focusTarget.lat, focusTarget.lon], 11, { duration: 1.4 });
      }
    });

    return () => cancelAnimationFrame(animId);
  }, [focusTarget]);

  return (
    <div style={{ position: 'relative', width: '100%', height: 'calc(100vh - 120px)', background: '#070c14' }}>
      {/* Top Floating Command Bar */}
      <div
        style={{
          position: 'absolute',
          top: '14px',
          left: '14px',
          right: '14px',
          zIndex: 1000,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          pointerEvents: 'none',
        }}
      >
        {/* Left Side: Basemap Switcher & Overlays */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', pointerEvents: 'auto' }}>
          {/* Basemap Switcher Pill */}
          <div
            className="glass-panel"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px',
              background: 'rgba(11, 17, 32, 0.94)',
              borderRadius: '12px',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
            }}
          >
            <div style={{ padding: '0 6px', color: 'var(--accent-cyan)' }}>
              <Layers size={14} />
            </div>

            <button
              onClick={() => handleBasemapChange('satellite')}
              style={{
                background: activeBasemap === 'satellite' ? 'linear-gradient(135deg, #0284c7, #38bdf8)' : 'transparent',
                color: activeBasemap === 'satellite' ? '#ffffff' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: '8px',
                padding: '5px 9px',
                fontSize: '0.74rem',
                fontWeight: activeBasemap === 'satellite' ? 800 : 600,
                cursor: 'pointer',
              }}
            >
              🛰️ Satellite
            </button>

            <button
              onClick={() => handleBasemapChange('topo')}
              style={{
                background: activeBasemap === 'topo' ? 'linear-gradient(135deg, #0284c7, #38bdf8)' : 'transparent',
                color: activeBasemap === 'topo' ? '#ffffff' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: '8px',
                padding: '5px 9px',
                fontSize: '0.74rem',
                fontWeight: activeBasemap === 'topo' ? 800 : 600,
                cursor: 'pointer',
              }}
            >
              🏔️ Topo Terrain
            </button>

            <button
              onClick={() => handleBasemapChange('dark')}
              style={{
                background: activeBasemap === 'dark' ? 'linear-gradient(135deg, #0284c7, #38bdf8)' : 'transparent',
                color: activeBasemap === 'dark' ? '#ffffff' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: '8px',
                padding: '5px 9px',
                fontSize: '0.74rem',
                fontWeight: activeBasemap === 'dark' ? 800 : 600,
                cursor: 'pointer',
              }}
            >
              🌑 Tactical Dark
            </button>

            <button
              onClick={() => handleBasemapChange('osm')}
              style={{
                background: activeBasemap === 'osm' ? 'linear-gradient(135deg, #0284c7, #38bdf8)' : 'transparent',
                color: activeBasemap === 'osm' ? '#ffffff' : 'var(--text-secondary)',
                border: 'none',
                borderRadius: '8px',
                padding: '5px 9px',
                fontSize: '0.74rem',
                fontWeight: activeBasemap === 'osm' ? 800 : 600,
                cursor: 'pointer',
              }}
            >
              🗺️ Roads
            </button>
          </div>

          {/* Direct Live Location Search on Map */}
          <LocationSearchBar
            onLocationSelect={(loc) => {
              if (leafletMapRef.current) {
                leafletMapRef.current.flyTo([loc.lat, loc.lon], 12, { duration: 1.4 });
              }
            }}
            placeholder="Search on map..."
            style={{ width: '190px' }}
          />

          {/* Quick-Jump Dropdown */}
          <div
            className="glass-panel"
            style={{
              background: 'rgba(11, 17, 32, 0.94)',
              padding: '4px 10px',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Compass size={14} color="var(--accent-cyan)" />
            <select
              value={selectedJumpTarget}
              onChange={(e) => handleFlyToLocation(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#ffffff',
                fontSize: '0.75rem',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="" style={{ background: '#0f172a' }}>✈️ Fly to Location...</option>
              <optgroup label="🛣️ SafeRoute Transit Corridors" style={{ background: '#0f172a' }}>
                <option value="badrinath_nh58" style={{ background: '#0f172a' }}>🛣️ NH-58 Badrinath Corridor (298 km)</option>
                <option value="kedarnath_nh107" style={{ background: '#0f172a' }}>🛣️ NH-107 Kedarnath Corridor (76 km)</option>
                <option value="gangotri_nh34" style={{ background: '#0f172a' }}>🛣️ NH-34 Gangotri Corridor (242 km)</option>
                <option value="konkan_nh66" style={{ background: '#0f172a' }}>🛣️ NH-66 Konkan Ghats (340 km)</option>
              </optgroup>
              <optgroup label="Char Dham & Mountain Passes" style={{ background: '#0f172a' }}>
                {CHAR_DHAM_SHRINES.map((s) => (
                  <option key={s.id} value={s.name} style={{ background: '#0f172a' }}>
                    🕉️ {s.name} ({s.elevation}m)
                  </option>
                ))}
              </optgroup>
              <optgroup label="13 Uttarakhand Districts" style={{ background: '#0f172a' }}>
                {DETAILED_DISTRICT_BOUNDARIES.map((d) => (
                  <option key={d.name} value={d.name} style={{ background: '#0f172a' }}>
                    📍 {d.name} ({d.hindi_name})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>

        {/* Right Side: Hazard Simulation Toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', pointerEvents: 'auto' }}>
          <button
            onClick={() => setIsSimulating(!isSimulating)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: isSimulating
                ? 'linear-gradient(135deg, #ef4444, #b91c1c)'
                : 'rgba(16, 23, 38, 0.95)',
              border: isSimulating ? '1px solid #fca5a5' : '1px solid rgba(239, 68, 68, 0.4)',
              color: '#ffffff',
              padding: '8px 14px',
              borderRadius: '12px',
              fontSize: '0.78rem',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: isSimulating ? '0 0 25px rgba(239, 68, 68, 0.7)' : '0 4px 12px rgba(0,0,0,0.5)',
              transition: 'all 0.25s ease',
            }}
          >
            <Flame size={15} color={isSimulating ? '#ffffff' : '#f59e0b'} />
            <span>{isSimulating ? 'Active: Cloudburst Surge' : '⚡ Simulate Cloudburst Surge'}</span>
          </button>
        </div>
      </div>

      {/* Layer Visibility Pills Overlay (Bottom Right) */}
      <div
        style={{
          position: 'absolute',
          top: '68px',
          right: '14px',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div
          className="glass-panel"
          style={{
            background: 'rgba(11, 17, 32, 0.92)',
            padding: '8px 10px',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            fontSize: '0.72rem',
            color: 'var(--text-secondary)',
          }}
        >
          <div style={{ fontWeight: 800, color: '#ffffff', marginBottom: '2px' }}>GIS LAYERS</div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showRadar}
              onChange={(e) => setShowRadar(e.target.checked)}
              style={{ accentColor: 'var(--accent-cyan)' }}
            />
            <span>🌧️ Live Rain Radar</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showShrines}
              onChange={(e) => setShowShrines(e.target.checked)}
              style={{ accentColor: 'var(--accent-cyan)' }}
            />
            <span>🕉️ Char Dham Shrines</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showRivers}
              onChange={(e) => setShowRivers(e.target.checked)}
              style={{ accentColor: 'var(--accent-cyan)' }}
            />
            <span>🌊 Rivers & Confluences</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showHotspots}
              onChange={(e) => setShowHotspots(e.target.checked)}
              style={{ accentColor: 'var(--accent-cyan)' }}
            />
            <span>⚠️ Danger Hotspots</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showDistricts}
              onChange={(e) => setShowDistricts(e.target.checked)}
              style={{ accentColor: 'var(--accent-cyan)' }}
            />
            <span>📍 13 District Polygons</span>
          </label>

          <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showCorridors}
              onChange={(e) => setShowCorridors(e.target.checked)}
              style={{ accentColor: 'var(--accent-cyan)' }}
            />
            <span style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>🛣️ SafeRoute Corridors</span>
          </label>
        </div>
      </div>

      {/* Map Container */}
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* Floating Legend (Bottom Left) */}
      <div
        className="glass-panel"
        style={{
          position: 'absolute',
          bottom: '80px',
          left: '14px',
          zIndex: 900,
          background: 'rgba(11, 17, 32, 0.94)',
          padding: '10px 14px',
          borderRadius: '14px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          fontSize: '0.72rem',
          color: 'var(--text-secondary)',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
        }}
      >
        <div style={{ fontWeight: 800, color: '#ffffff', marginBottom: '2px' }}>METEOROLOGICAL RISK & ROUTE INDEX</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', boxShadow: '0 0 8px #ef4444' }} />
          <span>Critical Danger / Road Closure</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f97316' }} />
          <span>Warning Stage / Route Caution</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
          <span>Normal Baseline / Clear Route</span>
        </div>
        <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '4px', marginTop: '2px', display: 'flex', gap: '10px' }}>
          <span>🛣️ Corridors</span>
          <span>🕉️ Shrines</span>
          <span>🌊 Rivers</span>
          <span>⚠️ Hotspots</span>
        </div>
      </div>

      {/* District & Hotspot Inspector Drawer */}
      <DistrictDrawer
        feature={selectedFeature}
        onClose={() => setSelectedFeature(null)}
        onAskAboutDistrict={onAskAboutDistrict}
      />

      {/* SafeRoute AI Corridor Resilience Drawer */}
      <CorridorDrawer
        assessment={selectedCorridor}
        onClose={() => setSelectedCorridor(null)}
        onAskAboutRoute={(name, status) => {
          setSelectedCorridor(null);
          onAskAboutDistrict(name, `corridor resilience status: ${status}`);
        }}
      />
    </div>
  );
};
