export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface RouteGeometry {
  type: 'LineString';
  coordinates: [number, number][]; // [longitude, latitude] GeoJSON standard
}

export interface RouteResult {
  geometry: RouteGeometry;
  distanceMeters: number;
  durationSeconds: number;
}

/**
 * Pluggable abstraction for calculating road routes between technician origin
 * and site destination.
 */
export interface RoutingProvider {
  readonly name: string;
  calculateRoute(
    origin: Coordinates,
    destination: Coordinates,
  ): Promise<RouteResult | null>;
}
