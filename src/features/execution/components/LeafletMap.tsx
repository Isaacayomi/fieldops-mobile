import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type {
  Coordinates,
  RouteGeometry,
} from '../../../services/routing/RoutingProvider';
import {
  DEFAULT_TILE_PROVIDER,
  type TileProviderConfig,
} from '../../../services/map/TileProvider';
import { colors } from '../../../shared/theme/tokens';

export interface LeafletMapProps {
  destination: Coordinates | null;
  technicianLocation: Coordinates | null;
  routeGeometry: RouteGeometry | null;
  tileProvider?: TileProviderConfig;
  onTileError?: () => void;
  style?: any;
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  destination,
  technicianLocation,
  routeGeometry,
  tileProvider = DEFAULT_TILE_PROVIDER,
  onTileError,
  style,
}) => {
  const webViewRef = useRef<WebView>(null);

  // Generate HTML bundle for Leaflet map
  const htmlContent = useMemo(() => {
    const initialLat =
      destination?.latitude ?? technicianLocation?.latitude ?? 6.5244;
    const initialLng =
      destination?.longitude ?? technicianLocation?.longitude ?? 3.3792;
    const initialZoom = 13;

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; background: #F8F9FA; font-family: -apple-system, sans-serif; }
    
    /* Custom Destination Pin Icon */
    .dest-pin {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .dest-pin svg {
      filter: drop-shadow(0 4px 6px rgba(15, 23, 42, 0.35));
    }

    /* Custom Technician Location Pulse Icon */
    .tech-marker {
      position: relative;
      width: 24px;
      height: 24px;
    }
    .tech-pulse {
      position: absolute;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: rgba(29, 78, 216, 0.25);
      border: 2px solid rgba(29, 78, 216, 0.6);
      animation: pulse 2s infinite ease-out;
    }
    .tech-dot {
      position: absolute;
      top: 5px;
      left: 5px;
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #1D4ED8;
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
    }

    @keyframes pulse {
      0% { transform: scale(0.8); opacity: 1; }
      100% { transform: scale(1.6); opacity: 0; }
    }

    /* Attribution styling lifted above the collapsed bottom sheet */
    .leaflet-bottom {
      bottom: 175px !important;
    }
    .leaflet-control-attribution {
      background: rgba(248, 249, 250, 0.92) !important;
      font-size: 9px !important;
      color: #64748B !important;
      padding: 3px 8px !important;
      border-radius: 6px !important;
      margin-right: 12px !important;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1) !important;
    }
    .leaflet-control-attribution a {
      color: #1D4ED8 !important;
      text-decoration: none !important;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    let map = L.map('map', {
      zoomControl: false,
      attributionControl: true
    }).setView([${initialLat}, ${initialLng}], ${initialZoom});

    // Add Base Tile Layer
    const baseLayer = L.tileLayer('${tileProvider.urlTemplate}', {
      maxZoom: ${tileProvider.maxZoom},
      minZoom: ${tileProvider.minZoom},
      attribution: '${tileProvider.attribution}',
      ${tileProvider.subdomains ? `subdomains: ${JSON.stringify(tileProvider.subdomains)},` : ''}
    }).addTo(map);

    ${
      tileProvider.referenceUrlTemplate
        ? `// Add Reference Labels Overlay
    const refLayer = L.tileLayer('${tileProvider.referenceUrlTemplate}', {
      maxZoom: ${tileProvider.maxZoom},
      minZoom: ${tileProvider.minZoom},
      pane: 'overlayPane'
    }).addTo(map);`
        : ''
    }

    let hasFallenBack = false;
    baseLayer.on('tileerror', function() {
      if (!hasFallenBack) {
        hasFallenBack = true;
        // Fallback to OSM Standard if base layer fails
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors'
        }).addTo(map);
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'TILE_ERROR' }));
        }
      }
    });

    let destMarker = null;
    let techMarker = null;
    let routePolyline = null;

    // Destination Pin SVG Icon
    const destIcon = L.divIcon({
      className: 'dest-pin',
      html: '<svg width="32" height="42" viewBox="0 0 24 32" fill="none">' +
            '<path d="M12 0C5.37 0 0 5.37 0 12C0 21 12 32 12 32C12 32 24 21 24 12C24 5.37 18.63 0 12 0Z" fill="#1D4ED8"/>' +
            '<circle cx="12" cy="11" r="5" fill="#FFFFFF"/>' +
            '<circle cx="12" cy="11" r="2.5" fill="#0F172A"/>' +
            '</svg>',
      iconSize: [32, 42],
      iconAnchor: [16, 42],
    });

    // Technician Pulse SVG Icon
    const techIcon = L.divIcon({
      className: 'tech-marker',
      html: '<div class="tech-pulse"></div><div class="tech-dot"></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    window.updateState = function(state) {
      const bounds = [];

      // Update Destination Marker
      if (state.destination) {
        const destPos = [state.destination.latitude, state.destination.longitude];
        bounds.push(destPos);
        if (!destMarker) {
          destMarker = L.marker(destPos, { icon: destIcon }).addTo(map);
        } else {
          destMarker.setLatLng(destPos);
        }
      } else if (destMarker) {
        map.removeLayer(destMarker);
        destMarker = null;
      }

      // Update Technician Marker
      if (state.technician) {
        const techPos = [state.technician.latitude, state.technician.longitude];
        bounds.push(techPos);
        if (!techMarker) {
          techMarker = L.marker(techPos, { icon: techIcon }).addTo(map);
        } else {
          techMarker.setLatLng(techPos);
        }
      } else if (techMarker) {
        map.removeLayer(techMarker);
        techMarker = null;
      }

      // Update Road Route Polyline
      if (state.routeGeometry && state.routeGeometry.coordinates && state.routeGeometry.coordinates.length > 0) {
        // GeoJSON coordinates are [longitude, latitude], Leaflet needs [latitude, longitude]
        const latLngs = state.routeGeometry.coordinates.map(pt => [pt[1], pt[0]]);
        if (!routePolyline) {
          routePolyline = L.polyline(latLngs, {
            color: '#1D4ED8',
            weight: 5,
            opacity: 0.85,
            lineCap: 'round',
            lineJoin: 'round'
          }).addTo(map);
        } else {
          routePolyline.setLatLngs(latLngs);
        }
        bounds.push(...latLngs);
      } else if (routePolyline) {
        map.removeLayer(routePolyline);
        routePolyline = null;
      }

      // Auto fit map bounds if we have points
      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [60, 60], maxZoom: 16 });
      } else if (bounds.length === 1) {
        map.setView(bounds[0], 15);
      }
    };

    window.recenterMap = function() {
      if (techMarker && destMarker) {
        map.fitBounds([techMarker.getLatLng(), destMarker.getLatLng()], { padding: [60, 60] });
      } else if (techMarker) {
        map.setView(techMarker.getLatLng(), 15, { animate: true });
      } else if (destMarker) {
        map.setView(destMarker.getLatLng(), 15, { animate: true });
      }
    };
  </script>
</body>
</html>`;
  }, [destination, technicianLocation, tileProvider]);

  // Push updated state whenever coordinates or route geometry change
  const syncMapState = useCallback(() => {
    const payload = JSON.stringify({
      destination: destination
        ? {
            latitude: destination.latitude,
            longitude: destination.longitude,
          }
        : null,
      technician: technicianLocation
        ? {
            latitude: technicianLocation.latitude,
            longitude: technicianLocation.longitude,
          }
        : null,
      routeGeometry: routeGeometry ?? null,
    });

    const script = `if (window.updateState) { window.updateState(${payload}); }; true;`;
    webViewRef.current?.injectJavaScript(script);
  }, [destination, technicianLocation, routeGeometry]);

  useEffect(() => {
    syncMapState();
  }, [syncMapState]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'TILE_ERROR') {
        onTileError?.();
      }
    } catch {
      // ignore
    }
  };

  const handleRecenter = () => {
    webViewRef.current?.injectJavaScript('window.recenterMap(); true;');
  };

  return (
    <View style={[styles.container, style]}>
      <WebView
        ref={webViewRef}
        source={{ html: htmlContent }}
        onLoadEnd={syncMapState}
        onMessage={handleMessage}
        originWhitelist={['*']}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        scrollEnabled={false}
        overScrollMode="never"
        style={styles.webView}
      />

      {/* Floating Recenter Button */}
      <TouchableOpacity
        style={styles.recenterButton}
        onPress={handleRecenter}
        accessibilityLabel="Recenter map"
        accessibilityRole="button"
        activeOpacity={0.8}
      >
        <Text style={styles.recenterText}>🎯 Recenter</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    backgroundColor: colors.steelMist,
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  recenterButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  recenterText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.deepNavy,
  },
});
