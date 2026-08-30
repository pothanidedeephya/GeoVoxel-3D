import { VoxelUnit } from '../types/gis';
import { generate3DUlpin } from './ulpinGenerator';

export interface GeoJsonFeature {
  type: string;
  properties?: Record<string, any>;
  geometry: {
    type: string;
    coordinates: any;
  };
}

export interface GeoJsonCollection {
  type: string;
  features: GeoJsonFeature[];
}

export function parseGeoJsonContent(jsonText: string, fileName: string = 'cadastre.geojson'): {
  fileName: string;
  totalFeatures: number;
  crs: string;
  units: VoxelUnit[];
  boundingBox: [number, number, number, number];
} {
  let data: GeoJsonCollection;
  try {
    data = JSON.parse(jsonText);
  } catch (err) {
    throw new Error('Invalid JSON format in GeoJSON upload');
  }

  if (!data.features || !Array.isArray(data.features)) {
    throw new Error('GeoJSON must contain a FeatureCollection with a features array');
  }

  const units: VoxelUnit[] = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  data.features.forEach((feature, idx) => {
    const props = feature.properties || {};
    const floor = props.floor || (idx % 10) + 1;
    const unitName = props.unitNumber || props.name || `Unit ${floor}0${(idx % 4) + 1}`;
    const floorHeightM = props.height || 3.2;
    const plinthM = 14.2 + (floor - 1) * floorHeightM;
    const mslM = 510.6 + (floor - 1) * floorHeightM;

    const w = props.width || 10.0;
    const d = props.depth || 8.5;
    const relX = ((idx % 2 === 0 ? -1 : 1) * 7.0);
    const relZ = ((Math.floor(idx / 2) % 2 === 0 ? -1 : 1) * 5.0);

    const coords: [number, number, number][] = [
      [relX - w / 2, plinthM, relZ - d / 2],
      [relX + w / 2, plinthM, relZ - d / 2],
      [relX + w / 2, plinthM + floorHeightM, relZ + d / 2],
      [relX - w / 2, plinthM + floorHeightM, relZ + d / 2],
    ];

    const { ulpin } = generate3DUlpin({
      stateCode: props.stateCode || '28',
      districtCode: props.districtCode || '502',
      parcelId: props.parcelId || '14029384721',
      buildingId: props.buildingId || 'A',
      floor,
      unitNumber: `${floor}0${(idx % 4) + 1}`,
      mslElevationM: mslM,
      plinthHeightM: plinthM,
      coordinates: coords,
    });

    units.push({
      id: `geojson-unit-${floor}-${idx + 1}`,
      unitNumber: unitName,
      floor,
      floorLabel: `Floor ${floor}`,
      buildingId: 'bldg-aurora-a',
      buildingName: props.buildingName || 'Aurora Heights Tower A',
      ulpin3D: ulpin,
      plotNumber: props.plotNumber || 'Plot 42/B, Sector 9',
      cadastralSurveyNo: props.surveyNo || 'CSN-88219',
      unitType: props.unitType || (idx % 2 === 0 ? '3BHK' : '2BHK'),
      carpetAreaSqFt: props.areaSqFt || 1350,
      builtUpAreaSqFt: Math.round((props.areaSqFt || 1350) * 1.25),
      carpetAreaSqM: Math.round((props.areaSqFt || 1350) * 0.092903),
      undividedLandSharePct: 3.8,
      plinthHeightM: plinthM,
      mslElevationM: mslM,
      ownerName: props.owner || 'Registered Property Holder',
      ownerAadhaarMasked: 'XXXX-XXXX-4519',
      titleStatus: 'VERIFIED_CLEAN',
      reraApproved: true,
      reraRegNo: 'P52100028912',
      taxStatus: 'PAID',
      dimensions: { width: w, depth: d, height: floorHeightM },
      relativePosition: { x: relX, y: plinthM - 14.2, z: relZ },
      postgisGeomText: `ST_GeomFromGeoJSON('${JSON.stringify(feature.geometry)}')`,
      hasEncroachment: false,
    });
  });

  return {
    fileName,
    totalFeatures: data.features.length,
    crs: 'EPSG:32643 (WGS84 / UTM zone 43N)',
    units,
    boundingBox: [73.856, 18.520, 73.858, 18.522],
  };
}
