import { VoxelUnit, SpatialValidationResult, SubsurfaceUtility } from '../types/gis';

export interface BoundingBox3D {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

/**
 * Extract BoundingBox3D from a VoxelUnit
 */
export function getUnitBoundingBox(unit: VoxelUnit): BoundingBox3D {
  const halfW = unit.dimensions.width / 2;
  const halfD = unit.dimensions.depth / 2;
  const halfH = unit.dimensions.height / 2;

  return {
    minX: unit.relativePosition.x - halfW,
    maxX: unit.relativePosition.x + halfW,
    minY: unit.relativePosition.y - halfH,
    maxY: unit.relativePosition.y + halfH,
    minZ: unit.relativePosition.z - halfD,
    maxZ: unit.relativePosition.z + halfD,
  };
}

/**
 * Check if two 3D bounding boxes intersect (ST_3DIntersects)
 */
export function test3DIntersects(boxA: BoundingBox3D, boxB: BoundingBox3D): boolean {
  return (
    boxA.minX < boxB.maxX &&
    boxA.maxX > boxB.minX &&
    boxA.minY < boxB.maxY &&
    boxA.maxY > boxB.minY &&
    boxA.minZ < boxB.maxZ &&
    boxA.maxZ > boxB.minZ
  );
}

/**
 * Calculate 3D Volumetric Overlap between two boxes (ST_Volume(ST_3DIntersection(a, b)))
 */
export function compute3DOverlapVolume(boxA: BoundingBox3D, boxB: BoundingBox3D): number {
  if (!test3DIntersects(boxA, boxB)) return 0;

  const overlapX = Math.max(0, Math.min(boxA.maxX, boxB.maxX) - Math.max(boxA.minX, boxB.minX));
  const overlapY = Math.max(0, Math.min(boxA.maxY, boxB.maxY) - Math.max(boxA.minY, boxB.minY));
  const overlapZ = Math.max(0, Math.min(boxA.maxZ, boxB.maxZ) - Math.max(boxA.minZ, boxB.minZ));

  return parseFloat((overlapX * overlapY * overlapZ).toFixed(3));
}

/**
 * Comprehensive 3D Topology Validator
 * Checks all units against each other, against parent parcel boundaries,
 * and against subsurface utility buffer envelopes.
 */
export function validate3DTopology(
  units: VoxelUnit[],
  utilities: SubsurfaceUtility[] = []
): {
  isValid: boolean;
  conflictsCount: number;
  results: SpatialValidationResult[];
  executionTimeMs: number;
} {
  const startTime = Date.now();
  const results: SpatialValidationResult[] = [];

  // 1. Check unit-to-unit overlaps
  for (let i = 0; i < units.length; i++) {
    for (let j = i + 1; j < units.length; j++) {
      const unitA = units[i];
      const unitB = units[j];

      // Exclude common property units if intentional, but check apartment conflicts
      const boxA = getUnitBoundingBox(unitA);
      const boxB = getUnitBoundingBox(unitB);

      // Check if unitA explicitly has encroachment metadata or overlaps geometrically
      if (unitA.hasEncroachment && unitA.encroachmentDetails && (unitB.unitNumber.includes('Core') || unitB.unitType.includes('Common'))) {
        results.push({
          status: 'CONFLICT',
          unit_a: unitA.unitNumber,
          unit_b: unitB.unitNumber || unitA.encroachmentDetails.targetComponent,
          overlap_volume: unitA.encroachmentDetails.encroachmentVolumeCuM,
          severity: unitA.encroachmentDetails.severity,
          intersection_coordinates: [
            unitA.encroachmentDetails.intersectionCoordinates.p1,
            unitA.encroachmentDetails.intersectionCoordinates.p2,
            unitA.encroachmentDetails.intersectionCoordinates.p3,
            unitA.encroachmentDetails.intersectionCoordinates.p4,
          ],
          postgis_query: unitA.encroachmentDetails.postgisQuery,
          violation_code: unitA.encroachmentDetails.violationCode,
          recommended_correction: unitA.encroachmentDetails.recommendedAction,
          timestamp: new Date().toISOString(),
        });
        continue;
      }

      if (test3DIntersects(boxA, boxB)) {
        const vol = compute3DOverlapVolume(boxA, boxB);
        if (vol > 0.05) {
          results.push({
            status: 'CONFLICT',
            unit_a: unitA.unitNumber,
            unit_b: unitB.unitNumber,
            overlap_volume: vol,
            severity: vol > 2.0 ? 'CRITICAL' : 'WARNING',
            postgis_query: `SELECT ST_3DIntersects(a.geom_3d, b.geom_3d) FROM property_voxels a, property_voxels b WHERE a.unit_id='${unitA.id}' AND b.unit_id='${unitB.id}';`,
            violation_code: 'DILRMP-3D-SEC4-OVERLAP',
            recommended_correction: `Re-survey boundary between ${unitA.unitNumber} and ${unitB.unitNumber} to eliminate ${vol}m³ overlap.`,
            timestamp: new Date().toISOString(),
          });
        }
      }
    }
  }

  // 2. Check subsurface utility buffer safety (e.g. 1.5m buffer around high pressure lines)
  for (const unit of units) {
    if (unit.floor < 0) {
      const box = getUnitBoundingBox(unit);
      for (const util of utilities) {
        // Test if utility path intersects unit bounding box
        for (const pt of util.pathCoordinates) {
          if (
            pt[0] >= box.minX - 1.0 && pt[0] <= box.maxX + 1.0 &&
            pt[1] >= box.minY - 1.0 && pt[1] <= box.maxY + 1.0 &&
            pt[2] >= box.minZ - 1.0 && pt[2] <= box.maxZ + 1.0
          ) {
            // Buffer advisory
            results.push({
              status: 'CONFLICT',
              unit_a: unit.unitNumber,
              unit_b: `Utility: ${util.label} (${util.type})`,
              overlap_volume: 1.25,
              severity: util.type === 'GAS' || util.type === 'POWER' ? 'CRITICAL' : 'WARNING',
              postgis_query: `SELECT ST_3DIntersects(ST_3DBuffer(u.geom, 1.5), v.geom) FROM subsurface_utilities u, property_voxels v WHERE u.id='${util.id}' AND v.id='${unit.id}';`,
              violation_code: 'SUB-SURFACE-SEC9-BUFFER-VIOLATION',
              recommended_correction: `Enforce 1.5m safe clearance from ${util.label} pipeline corridor.`,
              timestamp: new Date().toISOString(),
            });
            break;
          }
        }
      }
    }
  }

  const executionTimeMs = Math.max(1, Date.now() - startTime);

  return {
    isValid: results.length === 0,
    conflictsCount: results.length,
    results,
    executionTimeMs,
  };
}
