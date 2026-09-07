import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from '../theme/colors';

export function InteractiveRiskMap({
  centerLat = 30.3165,
  centerLon = 78.0322,
  zoom = 8,
  selectedLocation,
  corridors = [],
  onSelectFeature,
  hazardFilter = 'all',
}) {
  const webViewRef = useRef(null);

  // Send message to WebView when selectedLocation or center changes
  useEffect(() => {
    if (webViewRef.current && selectedLocation) {
      const script = `
        if (window.focusLocation) {
          window.focusLocation(${selectedLocation.lat}, ${selectedLocation.lon}, "${selectedLocation.name}");
        }
        true;
      `;
      webViewRef.current.injectJavaScript(script);
    }
  }, [selectedLocation]);

  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data && onSelectFeature) {
        onSelectFeature(data);
      }
    } catch (err) {
      console.warn('Map message parse notice:', err);
    }
  };

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; background: #080B10; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    
    /* Tactical Map UI Controls */
    .map-controls {
      position: absolute;
      top: 12px;
      left: 12px;
      right: 12px;
      z-index: 1000;
      display: flex;
      justify-content: space-between;
      pointer-events: none;
    }
    .ctrl-pill-group {
      display: flex;
      gap: 6px;
      pointer-events: auto;
      background: rgba(16, 23, 38, 0.85);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      padding: 4px;
      border-radius: 24px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
    }
    .ctrl-btn {
      background: transparent;
      border: none;
      color: #94A3B8;
      font-size: 11px;
      font-weight: 700;
      padding: 6px 12px;
      border-radius: 18px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .ctrl-btn.active {
      background: #0284C7;
      color: #FFFFFF;
      box-shadow: 0 0 10px rgba(2, 132, 199, 0.6);
    }

    /* Leaflet popup overrides */
    .leaflet-popup-content-wrapper {
      background: rgba(15, 23, 42, 0.95) !important;
      color: #F8FAFC !important;
      border-radius: 12px !important;
      border: 1px solid rgba(6, 182, 212, 0.5) !important;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6) !important;
      backdrop-filter: blur(10px);
    }
    .leaflet-popup-tip {
      background: rgba(15, 23, 42, 0.95) !important;
    }
    .leaflet-popup-content {
      margin: 12px 14px !important;
      font-size: 12px !important;
      line-height: 1.4 !important;
    }
    .popup-title {
      font-size: 14px;
      font-weight: 800;
      color: #38BDF8;
      margin-bottom: 4px;
    }
    .popup-badge {
      display: inline-block;
      font-size: 10px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 4px;
      margin-bottom: 6px;
      text-transform: uppercase;
    }
    .badge-critical { background: rgba(239, 68, 68, 0.25); color: #F87171; border: 1px solid #EF4444; }
    .badge-warning { background: rgba(245, 158, 11, 0.25); color: #FBBF24; border: 1px solid #F59E0B; }
    .badge-normal { background: rgba(16, 185, 129, 0.25); color: #34D399; border: 1px solid #10B981; }

    .pulse-marker {
      border-radius: 50%;
      box-shadow: 0 0 0 rgba(239, 68, 68, 0.7);
      animation: pulse 1.6s infinite;
    }
    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
      70% { box-shadow: 0 0 0 14px rgba(239, 68, 68, 0); }
      100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
    }
  </style>
</head>
<body>
  <div class="map-controls">
    <div class="ctrl-pill-group">
      <button id="btn-sat" class="ctrl-btn active" onclick="setBasemap('satellite')">Satellite</button>
      <button id="btn-dark" class="ctrl-btn" onclick="setBasemap('dark')">Dark GIS</button>
      <button id="btn-topo" class="ctrl-btn" onclick="setBasemap('topo')">Topo</button>
    </div>
  </div>

  <div id="map"></div>

  <script>
    var map = L.map('map', {
      center: [${centerLat}, ${centerLon}],
      zoom: ${zoom},
      zoomControl: false,
      attributionControl: false
    });

    // Basemaps
    var satLayer = L.layerGroup([
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18 }),
      L.tileLayer('https://cartodb-basemaps-{s}.global.ssl.fastly.net/dark_only_labels/{z}/{x}/{y}{r}.png', { maxZoom: 18, subdomains: 'abcd' })
    ]).addTo(map);

    var darkLayer = L.tileLayer('https://cartodb-basemaps-{s}.global.ssl.fastly.net/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19, subdomains: 'abcd' });
    var topoLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17 });

    function setBasemap(type) {
      document.getElementById('btn-sat').className = 'ctrl-btn' + (type === 'satellite' ? ' active' : '');
      document.getElementById('btn-dark').className = 'ctrl-btn' + (type === 'dark' ? ' active' : '');
      document.getElementById('btn-topo').className = 'ctrl-btn' + (type === 'topo' ? ' active' : '');

      map.removeLayer(satLayer);
      map.removeLayer(darkLayer);
      map.removeLayer(topoLayer);

      if (type === 'satellite') satLayer.addTo(map);
      if (type === 'dark') darkLayer.addTo(map);
      if (type === 'topo') topoLayer.addTo(map);
    }

    // High-Altitude & Major Highway Corridors
    var corridors = [
      {
        name: 'NH-58: Rishikesh - Badrinath Corridor',
        highway: 'NH-58',
        risk: 'warning',
        hazard: 'Slope Landslide & Active Slump',
        color: '#F59E0B',
        coords: [
          [30.1033, 78.2948], [30.1458, 78.5986], [30.2289, 78.7845],
          [30.2840, 78.9800], [30.3540, 79.2340], [30.4025, 79.3301],
          [30.5500, 79.5600], [30.7447, 79.4930]
        ]
      },
      {
        name: 'NH-109: Rudraprayag - Kedarnath Axis',
        highway: 'NH-109',
        risk: 'critical',
        hazard: 'Valley Flood Surge & Rockfall',
        color: '#EF4444',
        coords: [
          [30.2840, 78.9800], [30.3800, 79.0500], [30.5300, 79.0600],
          [30.6400, 79.0650], [30.7352, 79.0669]
        ]
      },
      {
        name: 'NH-134: Dharasu - Yamunotri Ridge',
        highway: 'NH-134',
        risk: 'warning',
        hazard: 'Erosion & Narrow Road Cutting',
        color: '#F59E0B',
        coords: [
          [30.6000, 78.3100], [30.7268, 78.4354], [30.8500, 78.4800],
          [30.9800, 78.4500], [31.0142, 78.4600]
        ]
      },
      {
        name: 'NH-125: Tanakpur - Pithoragarh Link',
        highway: 'NH-125',
        risk: 'normal',
        hazard: 'Clear / Nominal Fog Alert',
        color: '#10B981',
        coords: [
          [29.0722, 80.1075], [29.2800, 80.1200], [29.4300, 80.1800],
          [29.5826, 80.2181]
        ]
      },
      {
        name: 'NH-44: Delhi - Chandigarh Northern Transit',
        highway: 'NH-44',
        risk: 'normal',
        hazard: 'Clear High-Speed Flow',
        color: '#10B981',
        coords: [
          [28.6139, 77.2090], [29.3909, 76.9635], [29.9695, 76.8783],
          [30.3782, 76.7767], [30.7333, 76.7794]
        ]
      }
    ];

    corridors.forEach(function(c) {
      var poly = L.polyline(c.coords, {
        color: c.color,
        weight: 5,
        opacity: 0.85,
        dashArray: c.risk === 'critical' ? '8, 6' : null
      }).addTo(map);

      poly.on('click', function() {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'CORRIDOR_SELECTED',
            name: c.name,
            highway: c.highway,
            risk: c.risk,
            hazard: c.hazard
          }));
        }
      });
    });

    // Key Hotspots & District Telemetry Markers
    var points = [
      { name: 'Chamoli', lat: 30.4025, lon: 79.3301, risk: 'critical', hazard: 'High Slope Instability', rainfall: '48 mm/24h' },
      { name: 'Rudraprayag', lat: 30.2840, lon: 78.9800, risk: 'critical', hazard: 'Mandakini Confluence Surge', rainfall: '62 mm/24h' },
      { name: 'Uttarkashi', lat: 30.7268, lon: 78.4354, risk: 'warning', hazard: 'Steep Cutting Erosion', rainfall: '34 mm/24h' },
      { name: 'Dehradun', lat: 30.3165, lon: 78.0322, risk: 'normal', hazard: 'Moderate Showers', rainfall: '12 mm/24h' },
      { name: 'Nainital', lat: 29.3919, lon: 79.4542, risk: 'warning', hazard: 'Lake Basin Moisture & Fog', rainfall: '28 mm/24h' },
      { name: 'Pithoragarh', lat: 29.5826, lon: 80.2181, risk: 'normal', hazard: 'Clear High Valley', rainfall: '8 mm/24h' },
      { name: 'Shimla', lat: 31.1048, lon: 77.1734, risk: 'warning', hazard: 'Ridge Fog & Moisture', rainfall: '22 mm/24h' },
      { name: 'New Delhi', lat: 28.6139, lon: 77.2090, risk: 'normal', hazard: 'Urban Microclimate Flow', rainfall: '4 mm/24h' },
      { name: 'Mumbai', lat: 18.9220, lon: 72.8347, risk: 'warning', hazard: 'Coastal Marine Humidity & Surge', rainfall: '45 mm/24h' }
    ];

    points.forEach(function(pt) {
      var color = pt.risk === 'critical' ? '#EF4444' : (pt.risk === 'warning' ? '#F59E0B' : '#10B981');
      var badgeClass = pt.risk === 'critical' ? 'badge-critical' : (pt.risk === 'warning' ? 'badge-warning' : 'badge-normal');

      var marker = L.circleMarker([pt.lat, pt.lon], {
        radius: 9,
        fillColor: color,
        color: '#FFFFFF',
        weight: 2,
        opacity: 1,
        fillOpacity: 0.9
      }).addTo(map);

      var popupHtml = '<div class="popup-title">' + pt.name + '</div>' +
        '<div class="popup-badge ' + badgeClass + '">' + pt.risk.toUpperCase() + ' RISK</div>' +
        '<div><b>Hazard:</b> ' + pt.hazard + '</div>' +
        '<div><b>Rainfall:</b> ' + pt.rainfall + '</div>';

      marker.bindPopup(popupHtml);

      marker.on('click', function() {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'LOCATION_SELECTED',
            name: pt.name,
            lat: pt.lat,
            lon: pt.lon,
            risk: pt.risk,
            hazard: pt.hazard,
            rainfall: pt.rainfall
          }));
        }
      });
    });

    window.focusLocation = function(lat, lon, name) {
      map.flyTo([lat, lon], 10, { duration: 1.5 });
    };
  </script>
</body>
</html>
`;

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: htmlContent }}
        style={styles.webview}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loader}>
            <ActivityIndicator size="large" color={colors.accentCyan} />
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 380,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
    backgroundColor: colors.surface,
  },
  webview: {
    flex: 1,
    backgroundColor: '#080B10',
  },
  loader: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#080B10',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
