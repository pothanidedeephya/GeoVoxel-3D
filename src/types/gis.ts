export type RoleType = 'surveyor' | 'assessor' | 'citizen';

export type TitleStatus = 'VERIFIED_CLEAN' | 'DISPUTED_ENCROACHMENT' | 'MORTGAGE_LIEN' | 'PENDING_MUTATION';

export interface EncroachmentDetails {
  id: string;
  severity: 'CRITICAL' | 'WARNING';
  targetComponent: string;
  encroachmentDistanceM: number;
  encroachmentVolumeCuM: number;
  postgisQuery: string;
  intersectionCoordinates: {
    p1: [number, number, number];
    p2: [number, number, number];
    p3: [number, number, number];
    p4: [number, number, number];
  };
  detectedDate: string;
  violationCode: string;
  recommendedAction: string;
}

export interface VoxelUnit {
  id: string;
  unitNumber: string;
  floor: number;
  floorLabel: string;
  buildingId: string;
  buildingName: string;
  ulpin3D: string;
  plotNumber: string;
  cadastralSurveyNo: string;
  unitType: '2BHK' | '3BHK' | '4BHK Penthouse' | 'Retail Arcade' | 'Common Property (CPU)' | 'Substation' | 'Parking';
  carpetAreaSqFt: number;
  builtUpAreaSqFt: number;
  carpetAreaSqM: number;
  undividedLandSharePct: number;
  plinthHeightM: number;
  mslElevationM: number;
  ownerName: string;
  ownerAadhaarMasked: string;
  titleStatus: TitleStatus;
  reraApproved: boolean;
  reraRegNo: string;
  taxStatus: 'PAID' | 'PENDING' | 'DEFICIT_OVERDUE';
  taxDeficitAmount?: number;
  dimensions: {
    width: number;
    depth: number;
    height: number;
  };
  relativePosition: {
    x: number;
    y: number;
    z: number;
  };
  postgisGeomText: string;
  hasEncroachment?: boolean;
  encroachmentDetails?: EncroachmentDetails;
}

export type BasemapMode = 'cesium-satellite' | 'cesium-dark' | 'bhu-naksha' | 'lidar-elevation';

export interface LayerState {
  cadastralBase: boolean;
  lidarPointCloud: boolean;
  subsurfaceUtilities: boolean;
  commonPropertyUnits: boolean;
  taxDeficitHeatmap: boolean;
  sunShadows: boolean;
  wireframeMode: boolean;
  buildingGlassOpacity: number;
  basemapMode: BasemapMode;
  cesiumSatelliteOpacity: number;
  cesiumSurroundingBuildings: boolean;
  cesiumTerrainElevation: boolean;
}

export interface SearchResultItem {
  id: string;
  type: 'ulpin' | 'plot' | 'coordinate' | 'owner';
  title: string;
  subtitle: string;
  unitId?: string;
  badge: string;
}

export interface DroneIngestItem {
  id: string;
  fileName: string;
  fileSize: string;
  fileType: 'dxf' | 'ifc' | 'las' | 'geojson' | 'pdf';
  status: 'QUEUED' | 'PARSING' | 'EXTRACTING_FOOTPRINTS' | 'ST_3D_VALIDATING' | 'COMPLETE';
  progress: number;
  extractedVoxelsCount?: number;
  timestamp: string;
}

export interface SubsurfaceUtility {
  id: string;
  type: 'GAS' | 'WATER' | 'POWER' | 'SEWER' | 'FIBER';
  label: string;
  depthM: number;
  diameterMm: number;
  color: string;
  pathCoordinates: [number, number, number][];
  flowRateOrVoltage: string;
}

// System Health & Pipeline Interfaces
export interface SystemHealthStatus {
  api: 'online' | 'degraded' | 'offline';
  postgis: 'connected' | 'disconnected';
  engine3d: 'ready' | 'loading';
  ulpinGenerator: 'ready' | 'error';
  topologyEngine: 'ready' | 'busy';
  latencyMs: number;
  postgisVersion: string;
  spatialSrid: number;
  activePropertiesCount: number;
}

export interface SpatialValidationResult {
  status: 'CLEAN' | 'CONFLICT';
  unit_a: string;
  unit_b: string;
  overlap_volume: number;
  severity: 'CRITICAL' | 'WARNING' | 'NONE';
  intersection_coordinates?: [number, number, number][];
  postgis_query: string;
  violation_code: string;
  recommended_correction: string;
  timestamp: string;
}

export interface MutationBlock {
  blockIndex: number;
  previousHash: string;
  currentHash: string;
  timestamp: string;
  transactionId: string;
  unitId: string;
  oldOwner: string;
  newOwner: string;
  oldUlpin: string;
  newUlpin: string;
  spatialProofHash: string;
  validatorConsensusCount: number;
  status: 'CONFIRMED' | 'PENDING';
}

export interface LadmMappingSummary {
  party: {
    concept: 'LA_Party';
    description: 'Natural or non-natural legal person holding RRR rights';
    instancesCount: number;
  };
  rrr: {
    concept: 'LA_RRR';
    description: 'Rights (Freehold/Lease), Restrictions (Height/Zoning), Responsibilities (Taxes)';
    activeRestrictions: number;
  };
  baUnit: {
    concept: 'LA_BAUnit';
    description: 'Basic Administrative Unit - cadastral plot CSN-88219';
    parcelUlpin: string;
  };
  spatialUnit: {
    concept: 'LA_SpatialUnit';
    description: '3D Volumetric Strata Voxel unit with EPSG:32643 Polyhedron';
    voxelCount: number;
  };
}

export interface IngestPipelineStep {
  id: number;
  label: string;
  status: 'pending' | 'in_progress' | 'completed' | 'error';
  detail?: string;
}
