import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useJob } from '../work-orders/hooks';
import { useTechnicianLocation } from './hooks/useTechnicianLocation';
import { LeafletMap } from './components/LeafletMap';
import { EnRouteBottomSheet } from './components/EnRouteBottomSheet';
import { OsrmRoutingProvider } from '../../services/routing/osrmRoutingProvider';
import type { RouteResult } from '../../services/routing/RoutingProvider';
import { technicianService, mobileSupportService } from '../../services';
import { useWorkspace } from '../auth/SessionProvider';
import { colors } from '../../shared/theme/tokens';
import { StatePanel, Notice } from '../../shared/ui/Operational';

export interface EnRouteMapScreenProps {
  id: string;
}

export function EnRouteMapScreen({ id }: EnRouteMapScreenProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const workspace = useWorkspace();
  const { data, loading, error, retry } = useJob(id);

  const {
    location: technicianLocation,
    permissionStatus,
    requestPermission,
  } = useTechnicianLocation();

  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [isRouting, setIsRouting] = useState<boolean>(false);
  const [routingError, setRoutingError] = useState<boolean>(false);
  const [tileError, setTileError] = useState<boolean>(false);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [siteDetails, setSiteDetails] = useState<{
    contactName: string | null;
    operationalNotes: string | null;
  }>({ contactName: null, operationalNotes: null });

  const [geocodedDestination, setGeocodedDestination] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);

  const routingProvider = useMemo(() => new OsrmRoutingProvider(), []);

  // Geocode site address when backend site lacks explicit coordinates
  useEffect(() => {
    let active = true;
    const site = data?.site;
    if (
      !site ||
      (typeof site.latitude === 'number' &&
        typeof site.longitude === 'number' &&
        Number.isFinite(site.latitude) &&
        Number.isFinite(site.longitude))
    ) {
      setGeocodedDestination(null);
      setIsGeocoding(false);
      return;
    }

    const rawAddress = site.address?.trim();
    if (!rawAddress) {
      setGeocodedDestination(null);
      setIsGeocoding(false);
      return;
    }

    const parts = rawAddress
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    const candidates = [rawAddress];
    if (parts.length > 2) {
      candidates.push(parts.slice(-3).join(', '));
      candidates.push(parts.slice(-2).join(', '));
    }

    setIsGeocoding(true);
    void (async () => {
      for (const query of candidates) {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
            {
              headers: {
                Accept: 'application/json',
                'User-Agent': 'FieldOps-Mobile/1.0 (dispatch@fieldops.app)',
              },
            },
          );
          if (res.ok) {
            const results = (await res.json()) as Array<{
              lat?: string;
              lon?: string;
            }>;
            const first = results[0];
            const lat = first?.lat ? Number(first.lat) : NaN;
            const lon = first?.lon ? Number(first.lon) : NaN;
            if (Number.isFinite(lat) && Number.isFinite(lon)) {
              if (active) {
                setGeocodedDestination({ latitude: lat, longitude: lon });
                setIsGeocoding(false);
              }
              return;
            }
          }
        } catch {
          // Try Photon fallback
        }

        try {
          const photonRes = await fetch(
            `https://photon.komoot.io/api/?limit=1&q=${encodeURIComponent(query)}`,
            { headers: { Accept: 'application/json' } },
          );
          if (photonRes.ok) {
            const photon = (await photonRes.json()) as {
              features?: Array<{
                geometry?: { coordinates?: [number, number] };
              }>;
            };
            const coords = photon.features?.[0]?.geometry?.coordinates;
            const lon = coords && typeof coords[0] === 'number' ? coords[0] : NaN;
            const lat = coords && typeof coords[1] === 'number' ? coords[1] : NaN;
            if (Number.isFinite(lat) && Number.isFinite(lon)) {
              if (active) {
                setGeocodedDestination({ latitude: lat, longitude: lon });
                setIsGeocoding(false);
              }
              return;
            }
          }
        } catch {
          // Try next candidate
        }
      }
      if (active) {
        setGeocodedDestination(null);
        setIsGeocoding(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [data?.site]);

  // Destination site coordinates from existing data or geocoded address
  const destination = useMemo(() => {
    if (
      data?.site &&
      typeof data.site.latitude === 'number' &&
      typeof data.site.longitude === 'number' &&
      Number.isFinite(data.site.latitude) &&
      Number.isFinite(data.site.longitude)
    ) {
      return {
        latitude: data.site.latitude,
        longitude: data.site.longitude,
      };
    }
    return geocodedDestination;
  }, [data, geocodedDestination]);

  // Calculate real road route when both points are available
  useEffect(() => {
    let isCurrent = true;

    async function fetchRoute() {
      if (!technicianLocation || !destination) {
        setRouteResult(null);
        return;
      }

      setIsRouting(true);
      setRoutingError(false);

      try {
        const res = await routingProvider.calculateRoute(
          technicianLocation,
          destination,
        );
        if (!isCurrent) return;
        setIsRouting(false);
        if (res) {
          setRouteResult(res);
          setRoutingError(false);
        } else {
          setRouteResult(null);
          setRoutingError(true);
        }
      } catch {
        if (!isCurrent) return;
        setIsRouting(false);
        setRouteResult(null);
        setRoutingError(true);
      }
    }

    void fetchRoute();

    return () => {
      isCurrent = false;
    };
  }, [technicianLocation, destination, routingProvider]);

  // Load site context for operational notes & facility contacts
  useEffect(() => {
    let isCurrent = true;
    const siteId = data?.workOrder?.siteId;
    if (!siteId) return;

    const scope = {
      organizationId: workspace.organizationId,
      technicianId: workspace.technicianId,
    };

    void mobileSupportService
      .getSiteContext(scope, siteId)
      .then((ctx) => {
        if (!isCurrent || !ctx) return;
        const contact = ctx.contact;
        const contactStr = contact
          ? `${contact.name}${contact.role ? ` (${contact.role})` : ''}`
          : null;
        setSiteDetails({
          contactName: contactStr,
          operationalNotes: ctx.operationalNotes,
        });
      })
      .catch(() => {});

    return () => {
      isCurrent = false;
    };
  }, [
    workspace.organizationId,
    workspace.technicianId,
    data?.workOrder?.siteId,
  ]);

  // Lifecycle transition to 'On site'
  const handleArrivedOnSite = useCallback(async () => {
    if (isTransitioning) return; // Prevent duplicate requests
    setIsTransitioning(true);
    setActionError(null);

    const scope = {
      organizationId: workspace.organizationId,
      technicianId: workspace.technicianId,
    };

    try {
      await technicianService.updateStatus(scope, id, 'On site');
      setIsTransitioning(false);
      // Navigate back to work order detail
      router.replace({ pathname: '/jobs/[id]', params: { id } });
    } catch (err: any) {
      setIsTransitioning(false);
      const msg = err.message || 'Failed to update status to On site.';
      setActionError(msg);
      Alert.alert('Transition Error', msg);
    }
  }, [isTransitioning, workspace, id, router]);

  // Loading or Error States
  if (!data) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
        </View>
        <StatePanel
          title={
            loading
              ? 'Loading work order…'
              : error
                ? 'Unable to load work order'
                : 'Work order unavailable'
          }
          busy={loading}
          message={
            error || 'Only assigned work in this workspace is accessible.'
          }
          onRetry={retry}
        />
      </View>
    );
  }

  const { workOrder, site } = data;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Floating App Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>

        <View style={styles.topBarTitleBlock}>
          <Text style={styles.topBarTitle}>En Route Map</Text>
          <Text style={styles.topBarSubtitle}>{workOrder.reference}</Text>
        </View>

        <View style={{ width: 60 }} />
      </View>

      {/* Action / State Error Notice */}
      {actionError && (
        <View style={styles.notice}>
          <Notice>{actionError}</Notice>
        </View>
      )}

      {/* Permission Denied Notice */}
      {permissionStatus === 'denied' && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            GPS location is disabled. Foreground permission is required for live
            turn tracking.
          </Text>
          <TouchableOpacity
            style={styles.retryPermButton}
            onPress={requestPermission}
            activeOpacity={0.8}
          >
            <Text style={styles.retryPermText}>Enable GPS</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Missing Site Coordinates Warning */}
      {!destination && !isGeocoding && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            Site coordinates unavailable for this location. Use external
            navigation with the street address below.
          </Text>
        </View>
      )}

      {/* Tile Error Warning */}
      {tileError && (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            Map tiles currently unavailable. Showing road geometry.
          </Text>
        </View>
      )}

      {/* Map Viewport */}
      <View style={styles.mapContainer}>
        <LeafletMap
          destination={destination}
          technicianLocation={technicianLocation}
          routeGeometry={routeResult?.geometry ?? null}
          onTileError={() => setTileError(true)}
          style={styles.map}
        />
      </View>

      {/* Bottom Information Sheet */}
      <EnRouteBottomSheet
        workOrderRef={workOrder.reference}
        customerName={site?.name ?? 'Site Location'}
        siteName={site?.name ?? 'Assigned Facility'}
        siteAddress={site?.address ?? 'No physical address specified'}
        siteCoordinates={destination}
        operationalNotes={siteDetails.operationalNotes}
        contactName={siteDetails.contactName}
        routeResult={routeResult}
        isRouting={isRouting}
        routingError={routingError}
        onArrivedOnSite={handleArrivedOnSite}
        isTransitioning={isTransitioning}
        bottomInset={insets.bottom}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    zIndex: 10,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.cobalt,
  },
  topBarTitleBlock: {
    alignItems: 'center',
  },
  topBarTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.deepNavy,
  },
  topBarSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.inkSecondary,
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  warningBanner: {
    backgroundColor: '#FEF3C7',
    borderLeftWidth: 4,
    borderLeftColor: '#D97706',
    paddingVertical: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
    fontWeight: '500',
    marginRight: 8,
  },
  retryPermButton: {
    backgroundColor: '#D97706',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  retryPermText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  notice: {
    margin: 12,
  },
});
