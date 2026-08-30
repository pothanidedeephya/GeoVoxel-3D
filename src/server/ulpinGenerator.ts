import crypto from 'crypto';
import { VoxelUnit } from '../types/gis';

export interface UlpinParams {
  stateCode: string; // e.g. "28" (Maharashtra)
  districtCode: string; // e.g. "502" (Pune)
  parcelId: string; // e.g. "14029384721"
  buildingId: string; // e.g. "A"
  floor: number; // e.g. 4 -> "F04", -1 -> "B01"
  unitNumber: string; // e.g. "402" -> "U102"
  mslElevationM: number;
  plinthHeightM: number;
  coordinates: [number, number, number][];
}

/**
 * Deterministic 3D-ULPIN Generator (ISO 19152 / DILRMP 3D Extension)
 * Format: STATE-DISTRICT-PARCEL-BUILDING-FLOOR-UNIT-GEOMHASH
 * Example: 28-502-14029384721-A-F04-U102-7C91
 */
export function generate3DUlpin(params: UlpinParams): {
  ulpin: string;
  geomHash: string;
  fullHash: string;
  isDeterministic: boolean;
} {
  // Format floor code (e.g., F04, B01, B02, G00)
  const floorCode = params.floor < 0 
    ? `B0${Math.abs(params.floor)}` 
    : params.floor === 0 
      ? 'G00' 
      : `F${String(params.floor).padStart(2, '0')}`;

  // Format unit code
  const cleanUnitNum = params.unitNumber.replace(/[^0-9]/g, '');
  const unitCode = cleanUnitNum ? `U${cleanUnitNum.padStart(3, '0')}` : 'U001';

  // Deterministic Spatial Geometry Signature using SHA-256
  const coordString = params.coordinates
    .map(pt => `${pt[0].toFixed(3)},${pt[1].toFixed(3)},${pt[2].toFixed(3)}`)
    .join(';');

  const rawGeomPayload = `${params.stateCode}:${params.districtCode}:${params.parcelId}:${params.buildingId}:${floorCode}:${unitCode}:MSL${params.mslElevationM.toFixed(2)}:PLINTH${params.plinthHeightM.toFixed(2)}:[${coordString}]`;

  const fullHash = crypto.createHash('sha256').update(rawGeomPayload).digest('hex').toUpperCase();
  const geomHash = fullHash.substring(0, 4);

  const ulpin = `${params.stateCode}-${params.districtCode}-${params.parcelId}-${params.buildingId}-${floorCode}-${unitCode}-${geomHash}`;

  return {
    ulpin,
    geomHash,
    fullHash,
    isDeterministic: true,
  };
}

/**
 * Parse a 3D-ULPIN into its constituent components
 */
export function parse3DUlpin(ulpin: string) {
  const parts = ulpin.split('-');
  if (parts.length < 7) {
    return {
      isValid: false,
      error: 'Invalid 3D-ULPIN format. Expected 7 segments separated by hyphens.',
    };
  }

  return {
    isValid: true,
    stateCode: parts[0],
    districtCode: parts[1],
    parcelId: parts[2],
    buildingId: parts[3],
    floorCode: parts[4],
    unitCode: parts[5],
    geomHash: parts[6],
  };
}
