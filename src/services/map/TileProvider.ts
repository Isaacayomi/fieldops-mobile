export interface TileProviderConfig {
  readonly id: string;
  readonly name: string;
  readonly urlTemplate: string;
  readonly referenceUrlTemplate?: string;
  readonly attribution: string;
  readonly maxZoom: number;
  readonly minZoom: number;
  readonly subdomains?: string[];
}

/**
 * Esri World Gray Canvas Tile Provider
 *
 * Usage & Policy Verification:
 * 1. Base Layer: World_Light_Gray_Base delivers a neutral, monochrome grey basemap
 *    specifically designed to accentuate operational overlays (Cobalt route polylines and pins).
 * 2. Reference Layer: World_Light_Gray_Reference provides clean, transparent road names and city labels.
 * 3. Terms: Public ArcGIS Online REST tile endpoints do not require an API key or account credentials
 *    and do not impose watermarks. Standard attribution is required and embedded in the map control.
 * 4. Attribution: "Tiles © Esri — Sources: Esri, DeLorme, NAVTEQ, USGS, © OpenStreetMap contributors"
 */
const esriGrayCanvas: TileProviderConfig = {
  id: 'esriGrayCanvas',
  name: 'Esri World Gray Canvas',
  urlTemplate:
    'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
  referenceUrlTemplate:
    'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
  attribution:
    'Tiles &copy; Esri &mdash; Sources: Esri, DeLorme, NAVTEQ, &copy; OpenStreetMap contributors',
  maxZoom: 16,
  minZoom: 1,
};

/**
 * OpenStreetMap Standard Tile Provider (Fallback)
 *
 * 100% free under the Open Database License (ODbL).
 * Uses standard tile servers with compliant User-Agent headers and attribution.
 */
const osmStandard: TileProviderConfig = {
  id: 'osmStandard',
  name: 'OpenStreetMap Standard',
  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
  maxZoom: 19,
  minZoom: 1,
};

export const TILE_PROVIDERS: Record<string, TileProviderConfig> = {
  esriGrayCanvas,
  osmStandard,
};

export const DEFAULT_TILE_PROVIDER: TileProviderConfig = esriGrayCanvas;
export const FALLBACK_TILE_PROVIDER: TileProviderConfig = osmStandard;
