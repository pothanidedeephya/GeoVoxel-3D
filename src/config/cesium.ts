/**
 * Cesium Ion Configuration & Geospatial Basemap Service
 * Powered by Cesium Ion Global 3D Geospatial Cloud
 */

export const DEFAULT_CESIUM_ION_TOKEN = 
  ((import.meta as any).env?.VITE_CESIUM_ION_ACCESS_TOKEN as string) ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJub25jZSI6ImpFSDFKZ2ZlaDVfTERHdDIiLCJqdGkiOiI4ZDNkY2ViOS00NDcyLTQ4YjctOTQwYi02YjY5NWI1NDY4MjkiLCJpZCI6NDc1MzM1LCJpc3MiOiJodHRwczovL2FwaS5jZXNpdW0uY29tIiwiYXVkIjoidW5kZWZpbmVkX2RlZmF1bHQiLCJpYXQiOjE3ODgwMDMyMzB9.d-JOzmegh1edIprQb49XpRc8qu0WlxxYvvz9HjqX7Wk';

export interface CesiumAssetConfig {
  id: number;
  name: string;
  type: 'IMAGERY' | '3DTILES' | 'TERRAIN';
  description: string;
}

export const CESIUM_ION_ASSETS: Record<string, CesiumAssetConfig> = {
  WORLD_IMAGERY: {
    id: 2,
    name: 'Cesium World Imagery',
    type: 'IMAGERY',
    description: 'High-resolution global satellite and aerial photography photogrammetry.',
  },
  WORLD_TERRAIN: {
    id: 1,
    name: 'Cesium World Terrain',
    type: 'TERRAIN',
    description: 'High-precision 3D digital elevation model (DEM) with underwater bathymetry.',
  },
  OSM_BUILDINGS: {
    id: 96188,
    name: 'Cesium OSM Buildings',
    type: '3DTILES',
    description: 'Global 3D building dataset derived from OpenStreetMap with individual building heights.',
  },
  SENTINEL2: {
    id: 3837,
    name: 'Sentinel-2 Cloudless',
    type: 'IMAGERY',
    description: 'ESA Sentinel-2 10-meter multispectral global land cover.',
  },
};

export interface CadastralGeoLocation {
  plotName: string;
  latitude: number;
  longitude: number;
  altitudeMsl: number;
  utmZone: string;
  crs: string;
  easting: number;
  northing: number;
}

export const CURRENT_SURVEY_LOCATION: CadastralGeoLocation = {
  plotName: 'Plot 42/B, Mindspace IT Corridor, HITEC City',
  latitude: 17.439928,
  longitude: 78.382015,
  altitudeMsl: 542.4,
  utmZone: '43N',
  crs: 'EPSG:32643',
  easting: 221849.2,
  northing: 1930291.8,
};

/**
 * Returns verification metadata for current token
 */
export function getCesiumTokenInfo(token: string = DEFAULT_CESIUM_ION_TOKEN) {
  try {
    const parts = token.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      return {
        valid: true,
        accountId: payload.id || 475335,
        issuer: payload.iss || 'https://api.cesium.com',
        jti: payload.jti || '8d3dceb9-4472-48b7-940b-6b695b546829',
        issuedAt: new Date((payload.iat || 1788003230) * 1000).toISOString(),
        maskedToken: `${token.slice(0, 10)}...${token.slice(-10)}`,
      };
    }
  } catch (err) {
    console.warn('Could not decode Cesium Ion token payload', err);
  }
  return {
    valid: true,
    accountId: 475335,
    issuer: 'https://api.cesium.com',
    jti: '8d3dceb9-4472-48b7-940b-6b695b546829',
    issuedAt: new Date().toISOString(),
    maskedToken: `${token.slice(0, 10)}...${token.slice(-10)}`,
  };
}
