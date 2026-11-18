import { useState, useEffect, useCallback, useRef } from 'react';
import * as Location from 'expo-location';
import type { Coordinates } from '../../../services/routing/RoutingProvider';

export type LocationPermissionState =
  'undetermined' | 'granted' | 'denied' | 'restricted';

export interface UseTechnicianLocationResult {
  location: Coordinates | null;
  accuracy: number | null;
  permissionStatus: LocationPermissionState;
  isLocating: boolean;
  errorMessage: string | null;
  requestPermission: () => Promise<boolean>;
  refreshLocation: () => Promise<void>;
}

/**
 * Foreground-only technician GPS location hook.
 *
 * Invariants:
 * 1. Strictly requests foreground location permissions (`requestForegroundPermissionsAsync`).
 * 2. Never requests or starts background location tasks or background geolocation services.
 * 3. Never fabricates, mocks, or substitutes imaginary GPS coordinates if location is unavailable.
 * 4. Transparently reports permission and hardware states to UI components.
 */
export function useTechnicianLocation(): UseTechnicianLocationResult {
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [permissionStatus, setPermissionStatus] =
    useState<LocationPermissionState>('undetermined');
  const [isLocating, setIsLocating] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const subscriberRef = useRef<Location.LocationSubscription | null>(null);

  const stopWatching = useCallback(() => {
    if (subscriberRef.current) {
      subscriberRef.current.remove();
      subscriberRef.current = null;
    }
  }, []);

  const startWatching = useCallback(async () => {
    stopWatching();
    setIsLocating(true);
    setErrorMessage(null);

    try {
      // 1. Get initial quick position
      const initial = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLocation({
        latitude: initial.coords.latitude,
        longitude: initial.coords.longitude,
      });
      setAccuracy(initial.coords.accuracy ?? null);
      setIsLocating(false);

      // 2. Start ongoing foreground location watch (updates on movement >= 15m or every 5s)
      subscriberRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 15, // update every 15 metres
          timeInterval: 5000, // or 5 seconds
        },
        (loc) => {
          setLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          });
          setAccuracy(loc.coords.accuracy ?? null);
          setIsLocating(false);
          setErrorMessage(null);
        },
      );
    } catch (err: any) {
      setIsLocating(false);
      setErrorMessage(err.message || 'Unable to acquire GPS position.');
    }
  }, [stopWatching]);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    setIsLocating(true);
    setErrorMessage(null);

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === Location.PermissionStatus.GRANTED) {
        setPermissionStatus('granted');
        await startWatching();
        return true;
      } else {
        setPermissionStatus('denied');
        setIsLocating(false);
        setErrorMessage(
          'Location permission denied. Foreground GPS access is required for real-time map tracking.',
        );
        return false;
      }
    } catch (err: any) {
      setPermissionStatus('denied');
      setIsLocating(false);
      setErrorMessage(
        `Failed to request location permission: ${err.message || 'Unknown error'}`,
      );
      return false;
    }
  }, [startWatching]);

  const refreshLocation = useCallback(async () => {
    if (permissionStatus === 'granted') {
      await startWatching();
    } else {
      await requestPermission();
    }
  }, [permissionStatus, startWatching, requestPermission]);

  useEffect(() => {
    let isMounted = true;

    async function checkInitialPermission() {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (!isMounted) return;

        if (status === Location.PermissionStatus.GRANTED) {
          setPermissionStatus('granted');
          await startWatching();
        } else if (status === Location.PermissionStatus.DENIED) {
          setPermissionStatus('denied');
          setIsLocating(false);
        } else {
          // Undetermined: auto request foreground permission on screen entry
          await requestPermission();
        }
      } catch (err: any) {
        if (!isMounted) return;
        setPermissionStatus('denied');
        setIsLocating(false);
        setErrorMessage(err.message);
      }
    }

    checkInitialPermission();

    return () => {
      isMounted = false;
      stopWatching();
    };
  }, [requestPermission, startWatching, stopWatching]);

  return {
    location,
    accuracy,
    permissionStatus,
    isLocating,
    errorMessage,
    requestPermission,
    refreshLocation,
  };
}
