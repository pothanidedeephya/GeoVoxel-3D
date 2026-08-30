import { VoxelUnit, SubsurfaceUtility, LadmMappingSummary } from '../types/gis';
import { MOCK_VOXEL_UNITS, MOCK_SUBSURFACE_UTILITIES } from '../data/mockGisData';
import { validate3DTopology } from './spatialEngine';
import { mutationLedgerInstance } from './mutationLedger';

export class CadastreDatabase {
  private units: Map<string, VoxelUnit> = new Map();
  private utilities: SubsurfaceUtility[] = [];
  private parcelMetadata = {
    parcelId: '14029384721',
    plotNumber: 'Plot 42/B, Sector 9',
    surveyNumber: 'CSN-88219',
    revenueVillage: 'Haveli-Kalyani Nagar',
    taluka: 'Haveli',
    district: 'Pune (502)',
    state: 'Maharashtra (28)',
    srid: 32643,
    totalAreaSqM: 4250.0,
    permittedFsi: 2.75,
    maxVerticalHeightM: 48.0,
  };

  constructor() {
    this.resetToDefaultDataset();
  }

  public resetToDefaultDataset() {
    this.units.clear();
    MOCK_VOXEL_UNITS.forEach((unit) => {
      this.units.set(unit.id, { ...unit });
    });
    this.utilities = [...MOCK_SUBSURFACE_UTILITIES];
  }

  public getAllUnits(): VoxelUnit[] {
    return Array.from(this.units.values());
  }

  public getUnitById(id: string): VoxelUnit | undefined {
    return this.units.get(id);
  }

  public getUnitByUlpin(ulpin: string): VoxelUnit | undefined {
    const cleanUlpin = ulpin.trim().toUpperCase();
    for (const unit of this.units.values()) {
      if (unit.ulpin3D.toUpperCase() === cleanUlpin) {
        return unit;
      }
    }
    return undefined;
  }

  public addOrUpdateUnits(newUnits: VoxelUnit[]) {
    newUnits.forEach((u) => {
      this.units.set(u.id, u);
    });
  }

  public getSubsurfaceUtilities(): SubsurfaceUtility[] {
    return [...this.utilities];
  }

  public getParcelMetadata() {
    return { ...this.parcelMetadata };
  }

  public getLadmSummary(): LadmMappingSummary {
    const allUnits = this.getAllUnits();
    const uniqueOwners = new Set(allUnits.map(u => u.ownerName)).size;
    const activeRestrictions = allUnits.filter(u => u.hasEncroachment || u.titleStatus !== 'VERIFIED_CLEAN').length;

    return {
      party: {
        concept: 'LA_Party',
        description: 'Natural or non-natural legal person holding RRR rights',
        instancesCount: uniqueOwners,
      },
      rrr: {
        concept: 'LA_RRR',
        description: 'Rights (Freehold/Lease), Restrictions (Height/Zoning), Responsibilities (Taxes)',
        activeRestrictions,
      },
      baUnit: {
        concept: 'LA_BAUnit',
        description: 'Basic Administrative Unit - cadastral plot CSN-88219',
        parcelUlpin: '28-502-14029384721-0-000-0000-0000',
      },
      spatialUnit: {
        concept: 'LA_SpatialUnit',
        description: '3D Volumetric Strata Voxel unit with EPSG:32643 Polyhedron',
        voxelCount: allUnits.length,
      },
    };
  }

  public runTopologyCheck() {
    return validate3DTopology(this.getAllUnits(), this.getSubsurfaceUtilities());
  }

  public executeMutation(unitId: string, newOwner: string) {
    const unit = this.units.get(unitId);
    if (!unit) {
      throw new Error(`Unit with id ${unitId} not found`);
    }

    const oldOwner = unit.ownerName;
    unit.ownerName = newOwner;
    unit.titleStatus = 'VERIFIED_CLEAN';

    const block = mutationLedgerInstance.recordMutation({
      unitId: unit.id,
      oldOwner,
      newOwner,
      oldUlpin: unit.ulpin3D,
    });

    return {
      unit,
      mutationBlock: block,
    };
  }
}

export const cadastreDb = new CadastreDatabase();
