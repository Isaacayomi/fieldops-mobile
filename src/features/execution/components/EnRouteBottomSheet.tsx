import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
  Animated,
  PanResponder,
} from 'react-native';
import { colors } from '../../../shared/theme/tokens';
import type { RouteResult } from '../../../services/routing/RoutingProvider';

export interface EnRouteBottomSheetProps {
  workOrderRef: string;
  customerName: string;
  siteName: string;
  siteAddress: string;
  siteCoordinates: { latitude: number; longitude: number } | null;
  operationalNotes?: string | null;
  contactName?: string | null;
  routeResult: RouteResult | null;
  isRouting: boolean;
  routingError: boolean;
  onArrivedOnSite: () => void;
  isTransitioning: boolean;
  bottomInset: number;
}

const COLLAPSED_HEIGHT = 195;
const EXPANDED_HEIGHT = 410;
const DRAG_RANGE = EXPANDED_HEIGHT - COLLAPSED_HEIGHT; // ~215pt

export const EnRouteBottomSheet: React.FC<EnRouteBottomSheetProps> = ({
  workOrderRef,
  customerName,
  siteName,
  siteAddress,
  siteCoordinates,
  operationalNotes,
  contactName,
  routeResult,
  isRouting,
  routingError,
  onArrivedOnSite,
  isTransitioning,
  bottomInset,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // translateY: 0 = fully expanded, DRAG_RANGE = collapsed
  const [translateY] = useState(() => new Animated.Value(DRAG_RANGE));

  const snapTo = useCallback(
    (toExpanded: boolean) => {
      setIsExpanded(toExpanded);
      Animated.spring(translateY, {
        toValue: toExpanded ? 0 : DRAG_RANGE,
        useNativeDriver: true,
        bounciness: 4,
        speed: 14,
      }).start();
    },
    [translateY],
  );

  const toggleExpand = useCallback(() => {
    snapTo(!isExpanded);
  }, [isExpanded, snapTo]);

  // PanResponder to track vertical drag gestures
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gestureState) => {
          // Capture vertical swipes with threshold > 6pt
          return (
            Math.abs(gestureState.dy) > Math.abs(gestureState.dx) &&
            Math.abs(gestureState.dy) > 6
          );
        },
        onPanResponderGrant: () => {
          translateY.extractOffset();
        },
        onPanResponderMove: (_, gestureState) => {
          // Move with finger
          translateY.setValue(gestureState.dy);
        },
        onPanResponderRelease: (_, gestureState) => {
          translateY.flattenOffset();
          const current = (translateY as any)._value ?? DRAG_RANGE;

          // High upward velocity -> expand
          if (gestureState.vy < -0.4) {
            snapTo(true);
          }
          // High downward velocity -> collapse
          else if (gestureState.vy > 0.4) {
            snapTo(false);
          }
          // Dragged past threshold
          else if (current < DRAG_RANGE * 0.5) {
            snapTo(true);
          } else {
            snapTo(false);
          }
        },
        onPanResponderTerminate: () => {
          translateY.flattenOffset();
          const current = (translateY as any)._value ?? DRAG_RANGE;
          snapTo(current < DRAG_RANGE * 0.5);
        },
      }),
    [snapTo, translateY],
  );

  const handleExternalNavigation = async () => {
    if (!siteCoordinates) return;
    const { latitude, longitude } = siteCoordinates;
    const label = encodeURIComponent(`${siteName} - ${workOrderRef}`);

    const googleNavUrl = `google.navigation:q=${latitude},${longitude}`;
    const geoUrl =
      Platform.OS === 'ios'
        ? `maps://?q=${label}&ll=${latitude},${longitude}`
        : `geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`;
    const webFallbackUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

    try {
      if (Platform.OS === 'android') {
        const canOpenNav = await Linking.canOpenURL(googleNavUrl);
        if (canOpenNav) {
          await Linking.openURL(googleNavUrl);
          return;
        }
      }
      const canOpenGeo = await Linking.canOpenURL(geoUrl);
      if (canOpenGeo) {
        await Linking.openURL(geoUrl);
      } else {
        await Linking.openURL(webFallbackUrl);
      }
    } catch {
      await Linking.openURL(webFallbackUrl);
    }
  };

  // Format driving metrics only from valid road route
  const formattedDistance = routeResult
    ? routeResult.distanceMeters >= 1000
      ? `${(routeResult.distanceMeters / 1000).toFixed(1)} km`
      : `${Math.round(routeResult.distanceMeters)} m`
    : null;

  const formattedDuration = routeResult
    ? routeResult.durationSeconds >= 3600
      ? `${Math.floor(routeResult.durationSeconds / 3600)}h ${Math.round((routeResult.durationSeconds % 3600) / 60)}m`
      : `${Math.max(1, Math.round(routeResult.durationSeconds / 60))} min`
    : null;

  const totalHeight = EXPANDED_HEIGHT + Math.max(bottomInset, 16);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          height: totalHeight,
          paddingBottom: Math.max(bottomInset, 16) + 8,
          transform: [
            {
              translateY: translateY.interpolate({
                inputRange: [-40, 0, DRAG_RANGE, DRAG_RANGE + 40],
                outputRange: [-10, 0, DRAG_RANGE, DRAG_RANGE + 10],
              }),
            },
          ],
        },
      ]}
      {...panResponder.panHandlers}
    >
      {/* Tap/Drag Handle Header Area */}
      <TouchableOpacity
        style={styles.handleTouchable}
        onPress={toggleExpand}
        activeOpacity={0.8}
        accessibilityLabel={
          isExpanded ? 'Collapse bottom sheet' : 'Expand bottom sheet'
        }
        accessibilityRole="button"
      >
        <View style={styles.dragHandle} />
        <View style={styles.expandHintRow}>
          <Text style={styles.expandHintText}>
            {isExpanded ? '▼ Swipe down to collapse' : '▲ Swipe up for details'}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Header Info */}
      <View style={styles.headerRow}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>En route</Text>
        </View>
        <Text style={styles.workOrderRef}>{workOrderRef}</Text>
      </View>

      {/* Destination Block */}
      <View style={styles.destinationBlock}>
        <Text style={styles.siteName} numberOfLines={1}>
          {siteName}
        </Text>
        <Text style={styles.customerName}>{customerName}</Text>
        <Text style={styles.addressText} numberOfLines={isExpanded ? 3 : 1}>
          📍 {siteAddress}
        </Text>
      </View>

      {/* Road Routing Status Banner */}
      <View style={styles.routingBanner}>
        {isRouting ? (
          <View style={styles.routingRow}>
            <ActivityIndicator size="small" color={colors.cobalt} />
            <Text style={styles.routingStatusText}>
              Calculating road route…
            </Text>
          </View>
        ) : routeResult && formattedDistance && formattedDuration ? (
          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{formattedDuration}</Text>
              <Text style={styles.metricLabel}>Driving ETA</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={styles.metricValue}>{formattedDistance}</Text>
              <Text style={styles.metricLabel}>Road distance</Text>
            </View>
          </View>
        ) : routingError || !routeResult ? (
          <View style={styles.routingRow}>
            <Text style={styles.routingUnavailableText}>
              ⚠️ Road route unavailable
            </Text>
          </View>
        ) : null}
      </View>

      {/* Expanded Details Section (Shown when swiped up) */}
      {isExpanded && (
        <View style={styles.expandedSection}>
          {contactName ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Site Contact:</Text>
              <Text style={styles.detailValue}>{contactName}</Text>
            </View>
          ) : null}

          {operationalNotes ? (
            <View style={styles.notesBlock}>
              <Text style={styles.notesTitle}>Operational Notes</Text>
              <Text style={styles.notesBody}>{operationalNotes}</Text>
            </View>
          ) : (
            <View style={styles.notesBlock}>
              <Text style={styles.notesTitle}>Arrival Protocol</Text>
              <Text style={styles.notesBody}>
                Report to site security reception. Confirm arrival before
                commencing inspection work.
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionsRow}>
        {siteCoordinates && (
          <TouchableOpacity
            style={styles.navButton}
            onPress={handleExternalNavigation}
            activeOpacity={0.8}
            accessibilityLabel="Open external navigation"
            accessibilityRole="button"
          >
            <Text style={styles.navButtonText}>↗ Navigate</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[
            styles.arrivedButton,
            isTransitioning && styles.arrivedButtonDisabled,
          ]}
          onPress={onArrivedOnSite}
          disabled={isTransitioning}
          activeOpacity={0.85}
          accessibilityLabel="Mark arrived on site"
          accessibilityRole="button"
        >
          {isTransitioning ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.arrivedButtonText}>Arrived on site</Text>
          )}
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    paddingHorizontal: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 12,
    borderTopWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.08)',
    zIndex: 50,
  },
  handleTouchable: {
    paddingVertical: 4,
    alignItems: 'center',
    marginBottom: 4,
  },
  dragHandle: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 4,
  },
  expandHintRow: {
    alignItems: 'center',
  },
  expandHintText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.inkMuted,
    letterSpacing: 0.2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  badge: {
    backgroundColor: colors.cobaltSubtle,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.cobalt,
    textTransform: 'uppercase',
  },
  workOrderRef: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  destinationBlock: {
    marginBottom: 10,
  },
  siteName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.deepNavy,
    marginBottom: 2,
  },
  customerName: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.inkSecondary,
    marginBottom: 3,
  },
  addressText: {
    fontSize: 12,
    color: colors.ink,
    lineHeight: 16,
  },
  routingBanner: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  routingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  routingStatusText: {
    fontSize: 12,
    color: colors.inkSecondary,
    fontWeight: '500',
  },
  routingUnavailableText: {
    fontSize: 12,
    color: '#B45309',
    fontWeight: '600',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  metricItem: {
    alignItems: 'center',
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.deepNavy,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.inkSecondary,
    textTransform: 'uppercase',
    marginTop: 1,
  },
  metricDivider: {
    width: 1,
    height: 26,
    backgroundColor: '#E2E8F0',
  },
  expandedSection: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.deepNavy,
  },
  notesBlock: {
    marginTop: 4,
  },
  notesTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.deepNavy,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  notesBody: {
    fontSize: 12,
    color: colors.inkSecondary,
    lineHeight: 17,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  navButton: {
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.cobalt,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.cobalt,
  },
  arrivedButton: {
    flex: 1,
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: colors.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.cobalt,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  arrivedButtonDisabled: {
    opacity: 0.6,
  },
  arrivedButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
