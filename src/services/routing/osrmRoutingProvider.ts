import type {
  Coordinates,
  RouteResult,
  RoutingProvider,
} from './RoutingProvider';

/**
 * Open Source Routing Machine (OSRM) Public Demo Server Provider
 *
 * USAGE POLICY & LIMITATIONS:
 * 1. The public demo server (router.project-osrm.org) is strictly provided for development,
 *    testing, and educational purposes. It does not provide an SLA or high-availability guarantee.
 * 2. Rate limiting: Requests must be throttled to avoid overwhelming public community servers
 *    (maximum 1 request per second recommended).
 * 3. Commercial/Production Requirement: For production deployments, an organisation should run
 *    its own self-hosted OSRM container (e.g. `ghcr.io/project-osrm/osrm-backend`), host an instance
 *    of Valhalla, or contract a dedicated routing service provider with commercial uptime agreements.
 * 4. Resiliency: Any failure (network timeout, rate limit HTTP 429, or server error) must return null,
 *    triggering a clean "Route unavailable" failure state with external navigation fallback rather than
 *    fabricating road geometry or inventing estimated arrival times.
 */
export class OsrmRoutingProvider implements RoutingProvider {
  readonly name = 'OSRM Demo Server';
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(baseUrl = 'https://router.project-osrm.org', timeoutMs = 6000) {
    this.baseUrl = baseUrl;
    this.timeoutMs = timeoutMs;
  }

  async calculateRoute(
    origin: Coordinates,
    destination: Coordinates,
  ): Promise<RouteResult | null> {
    // Validate inputs
    if (
      !Number.isFinite(origin.latitude) ||
      !Number.isFinite(origin.longitude) ||
      !Number.isFinite(destination.latitude) ||
      !Number.isFinite(destination.longitude)
    ) {
      return null;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      // OSRM expects coordinates in {longitude},{latitude} format
      const coords = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
      const url = `${this.baseUrl}/route/v1/driving/${coords}?overview=full&geometries=geojson`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent':
            'FieldOpsMobile/1.0 (FieldOps Industrial Field Operations)',
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      if (
        data.code !== 'Ok' ||
        !Array.isArray(data.routes) ||
        data.routes.length === 0
      ) {
        return null;
      }

      const primaryRoute = data.routes[0];
      if (
        !primaryRoute.geometry ||
        !Array.isArray(primaryRoute.geometry.coordinates) ||
        typeof primaryRoute.distance !== 'number' ||
        typeof primaryRoute.duration !== 'number'
      ) {
        return null;
      }

      return {
        geometry: {
          type: 'LineString',
          coordinates: primaryRoute.geometry.coordinates,
        },
        distanceMeters: primaryRoute.distance,
        durationSeconds: primaryRoute.duration,
      };
    } catch {
      // Any network error, timeout, or parsing error fails cleanly to null
      return null;
    } finally {
      clearTimeout(timer);
    }
  }
}
