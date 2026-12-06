
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import {
  WebView,
  type WebViewMessageEvent,
} from 'react-native-webview';

import {
  hasCoordinates,
  type Coordinates,
} from '@/logic/branch-distance';

import type { BranchWithStatus } from '@/types/branch';

type Props = {
  branches: BranchWithStatus[];
  selectedId: string | null;
  location: Coordinates | null;
  onSelect: (id: string) => void;
};

const API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

export default function BranchMap({
  branches,
  selectedId,
  location,
  onSelect,
}: Props) {
  const colors = useTheme();
  const webViewRef =
    useRef<WebView<Record<never, never>>>(null);

  const [ready, setReady] = useState(false);

  const validBranches = branches
    .filter(hasCoordinates)
    .map((branch) => ({
      id: branch.id,
      name: branch.name,
      latitude: branch.latitude,
      longitude: branch.longitude,
    }));

  const payload = JSON.stringify({
    branches: validBranches,
    selectedId,
    location,
  });

  const source = useMemo(
    () => ({
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport"
    content="width=device-width, initial-scale=1.0, maximum-scale=1.0">

  <style>
    html, body, #map {
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
    }

    #status {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      box-sizing: border-box;
      font: 14px Arial, sans-serif;
      background: ${colors.sportSurface};
      color: ${colors.sportText};
      text-align: center;
      z-index: 10;
    }
  </style>
</head>

<body>
  <div id="map"></div>
  <div id="status">Loading Google Maps...</div>

  <script>
    let map;
    let AdvancedMarkerElement;
    let PinElement;
    let markers = [];
    let previousCoordinates = '';
    let zoomTimer = null;

    function showError(message) {
      const status = document.getElementById('status');
      status.textContent = message;
      status.style.display = 'flex';
    }

    // Animate the map towards the selected branch.
    function focusOnBranch(position) {
      if (!map) return;

      // Cancel any previous pending zoom.
      if (zoomTimer !== null) {
        clearTimeout(zoomTimer);
        zoomTimer = null;
      }

      // Smoothly move towards the selected coordinates.
      map.panTo(position);

      // Allow the camera movement to begin before zooming.
      zoomTimer = setTimeout(function () {
        const currentZoom = map.getZoom() || 11;

        if (currentZoom < 15) {
          map.setZoom(15);
        }

        map.panTo(position);
        zoomTimer = null;
      }, 350);
    }

    window.gm_authFailure = function () {
      showError(
        'Google Maps authentication failed. Check your API key.'
      );
    };

    window.initMap = async function () {
      try {
        const mapsLibrary =
          await google.maps.importLibrary('maps');

        const markerLibrary =
          await google.maps.importLibrary('marker');

        AdvancedMarkerElement =
          markerLibrary.AdvancedMarkerElement;

        PinElement = markerLibrary.PinElement;

        map = new mapsLibrary.Map(
          document.getElementById('map'),
          {
            center: { lat: 30.0444, lng: 31.2357 },
            zoom: 11,
            mapId: 'DEMO_MAP_ID',
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            zoomControl: true,
            gestureHandling: 'greedy'
          }
        );

        document.getElementById('status').style.display =
          'none';

        window.ReactNativeWebView.postMessage(
          JSON.stringify({ type: 'ready' })
        );
      } catch (error) {
        showError('Could not initialize Google Maps.');
      }
    };

    window.updateMap = function (data) {
      if (!map) return;

      markers.forEach(function (marker) {
        marker.map = null;
      });

      markers = [];

      const bounds = new google.maps.LatLngBounds();

      // Display all gym branch markers.
      data.branches.forEach(function (branch) {
        const position = {
          lat: branch.latitude,
          lng: branch.longitude
        };

        const selected = branch.id === data.selectedId;

        const pin = new PinElement({
          scale: selected ? 0.85 : 0.72,
          background: selected ? '${colors.sportBranchMapSelectedPin}' : '${colors.sportBranchMapPin}',
          borderColor: '${colors.sportBranchMapPinBorder}',
          glyphColor: '#FFFFFF'
        });

        const marker = new AdvancedMarkerElement({
          position: position,
          map: map,
          title: branch.name,
          gmpClickable: true,
          zIndex: selected ? 100 : 1
        });

        marker.append(pin);

        // Move and zoom towards the selected branch.
        marker.addEventListener('gmp-click', function () {
          focusOnBranch(position);

          // Select the corresponding branch card.
          window.ReactNativeWebView.postMessage(
            JSON.stringify({
              type: 'select',
              id: branch.id
            })
          );
        });

        markers.push(marker);
        bounds.extend(position);
      });

      // Display the user's current location.
      if (data.location) {
        const position = {
          lat: data.location.latitude,
          lng: data.location.longitude
        };

        const dot = document.createElement('div');

        dot.style.cssText =
          'width:16px;height:16px;' +
          'background:${colors.sportBranchMapLocation};' +
          'border:3px solid ${colors.sportBranchHeroText};' +
          'border-radius:50%;' +
          'box-shadow:0 0 0 6px ${colors.sportBranchMapHalo};';

        const userMarker = new AdvancedMarkerElement({
          position: position,
          map: map,
          title: 'Your location',
          anchorLeft: '-50%',
          anchorTop: '-50%',
          zIndex: 200
        });

        userMarker.append(dot);

        markers.push(userMarker);
        bounds.extend(position);
      }

      const coordinates = JSON.stringify({
        branches: data.branches.map(function (branch) {
          return [branch.latitude, branch.longitude];
        }),
        location: data.location
      });

      // Fit all markers only when coordinates change.
      // Selecting a branch must not reset the camera.
      if (
        !bounds.isEmpty() &&
        coordinates !== previousCoordinates
      ) {
        if (zoomTimer !== null) {
          clearTimeout(zoomTimer);
          zoomTimer = null;
        }

        map.fitBounds(bounds, 40);
        previousCoordinates = coordinates;
      }
    };
  </script>

  <script
    async
    src="https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(API_KEY ?? '')}&callback=initMap&loading=async&v=weekly"
    onerror="showError('Could not load Google Maps. Check your internet connection.')">
  </script>
</body>
</html>
      `,
    }),
    [colors]
  );

  useEffect(() => {
    if (ready) {
      webViewRef.current?.injectJavaScript(
        `window.updateMap(${payload}); true;`
      );
    }
  }, [ready, payload]);

  if (!API_KEY) {
    return (
      <Text style={[styles.notice, { color: colors.sportTextSecondary }]}>
        Google Maps API key has not been configured.
      </Text>
    );
  }

  if (validBranches.length === 0) {
    return (
      <Text style={[styles.notice, { color: colors.sportTextSecondary }]}>
        Map unavailable: branch coordinates have not
        been configured.
      </Text>
    );
  }

  return (
    <View style={styles.container}>
      <WebView<Record<never, never>>
        ref={webViewRef}
        source={source}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        style={[styles.map, { backgroundColor: colors.sportSurface }]}
        onLoadStart={() => setReady(false)}
        onMessage={(event: WebViewMessageEvent) => {
          try {
            const message = JSON.parse(
              event.nativeEvent.data
            );

            if (message.type === 'ready') {
              setReady(true);
            }

            if (
              message.type === 'select' &&
              validBranches.some(
                (branch) => branch.id === message.id
              )
            ) {
              onSelect(message.id);
            }
          } catch {
            // Ignore invalid messages.
          }
        }}
        renderError={() => (
          <View style={styles.error}>
            <Text style={{ color: colors.sportText }}>
              Could not load Google Maps.
              Please check your internet connection.
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 200,
    width: '100%',
    overflow: 'hidden',
  },

  map: {
    flex: 1,
  },

  notice: { padding: 16 },

  error: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
});
