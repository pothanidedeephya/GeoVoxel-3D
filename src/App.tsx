import React, { useState, useEffect } from 'react';
import { GeoVoxelCanvas } from './components/canvas/GeoVoxelCanvas';
import { PropertyInspector } from './components/PropertyInspector';
import { EncroachmentModal } from './components/EncroachmentModal';
import { SpatialDeedModal } from './components/SpatialDeedModal';
import { MutationDagModal } from './components/MutationDagModal';
import { DataIngestModal } from './components/DataIngestModal';
import { BottomStatusBar } from './components/BottomStatusBar';
import { GestureController } from './components/GestureController';
import { RoleType, LayerState, VoxelUnit, SystemHealthStatus, MutationBlock } from './types/gis';
import { MOCK_VOXEL_UNITS } from './data/mockGisData';
import { 
  Box, 
  Globe, 
  AlertTriangle, 
  Layers, 
  Split, 
  Building2, 
  CheckCircle2, 
  ChevronDown, 
  Sparkles,
  ShieldCheck,
  RotateCcw,
  UploadCloud,
  Activity,
  Database
} from 'lucide-react';

export default function App() {
  // Operating Role
  const [currentRole] = useState<RoleType>('surveyor');

  // Active Story Scenario for UI highlighting
  const [activeStory, setActiveStory] = useState<'overview' | 'conflict' | 'utilities'>('overview');

  // Active units in memory / database
  const [units, setUnits] = useState<VoxelUnit[]>(MOCK_VOXEL_UNITS);

  // System Health Status from Backend
  const [systemStatus, setSystemStatus] = useState<SystemHealthStatus>({
    api: 'online',
    postgis: 'connected',
    engine3d: 'ready',
    ulpinGenerator: 'ready',
    topologyEngine: 'ready',
    latencyMs: 1.2,
    postgisVersion: 'PostGIS 3.4.1 USE_GEOS=1 USE_PROJ=1 USE_STATS=1',
    spatialSrid: 32643,
    activePropertiesCount: MOCK_VOXEL_UNITS.length,
  });

  // GIS Layer Overlays
  const [layers, setLayers] = useState<LayerState>({
    cadastralBase: true,
    lidarPointCloud: true,
    subsurfaceUtilities: false,
    commonPropertyUnits: true,
    taxDeficitHeatmap: false,
    sunShadows: false,
    wireframeMode: true,
    buildingGlassOpacity: 0.65,
    basemapMode: 'cesium-satellite',
    cesiumSatelliteOpacity: 0.92,
    cesiumSurroundingBuildings: true,
    cesiumTerrainElevation: true,
  });

  // 3D Slicer & Exploded View State
  const [activeFloorSlice, setActiveFloorSlice] = useState<number | null>(null);
  const [isExploded, setIsExploded] = useState<boolean>(false);
  const [explodedOffset, setExplodedOffset] = useState<number>(1.8);

  // Voxel Unit Selection & Hover
  const [selectedUnit, setSelectedUnit] = useState<VoxelUnit | null>(null);
  const [hoveredUnit, setHoveredUnit] = useState<VoxelUnit | null>(null);

  // Modals
  const [isEncroachmentModalOpen, setIsEncroachmentModalOpen] = useState<boolean>(false);
  const [isSpatialDeedModalOpen, setIsSpatialDeedModalOpen] = useState<boolean>(false);
  const [activeDeedUnit, setActiveDeedUnit] = useState<VoxelUnit | null>(null);
  const [isMutationDagModalOpen, setIsMutationDagModalOpen] = useState<boolean>(false);
  const [activeMutationUnit, setActiveMutationUnit] = useState<VoxelUnit | null>(null);
  const [isDataIngestModalOpen, setIsDataIngestModalOpen] = useState<boolean>(false);

  // Load properties and system status from backend on mount
  useEffect(() => {
    const fetchSystemData = async () => {
      try {
        const [propsRes, statusRes] = await Promise.all([
          fetch('/api/properties'),
          fetch('/api/system/status'),
        ]);

        if (propsRes.ok) {
          const propsData = await propsRes.json();
          if (propsData.units && propsData.units.length > 0) {
            setUnits(propsData.units);
          }
        }

        if (statusRes.ok) {
          const statusData = await statusRes.json();
          setSystemStatus(statusData);
        }
      } catch (err) {
        console.warn('[GeoVoxel-3D] Using offline mock state fallback');
      }
    };

    fetchSystemData();
  }, []);

  // 1-Click Presentation Scenario 1: Overview
  const handleScenarioOverview = () => {
    setActiveStory('overview');
    setActiveFloorSlice(null);
    setIsExploded(false);
    setSelectedUnit(null);
    setLayers((prev) => ({
      ...prev,
      subsurfaceUtilities: false,
      cadastralBase: true,
      lidarPointCloud: true,
      buildingGlassOpacity: 0.65,
    }));
  };

  // 1-Click Presentation Scenario 2: Floor 4 Conflict (Flat 402 Encroachment)
  const handleScenarioFloor4Conflict = () => {
    setActiveStory('conflict');
    const unit402 = units.find(
      (u) => u.unitNumber.includes('402') || u.id === 'unit-4-102'
    ) || units[0];

    setActiveFloorSlice(4);
    setIsExploded(true);
    setExplodedOffset(2.0);
    setSelectedUnit(unit402);
    setLayers((prev) => ({
      ...prev,
      subsurfaceUtilities: false,
      buildingGlassOpacity: 0.75,
    }));
  };

  // 1-Click Presentation Scenario 3: Underground Utilities
  const handleScenarioUndergroundUtilities = () => {
    setActiveStory('utilities');
    setActiveFloorSlice(-1);
    setIsExploded(true);
    setExplodedOffset(2.2);
    setSelectedUnit(null);
    setLayers((prev) => ({
      ...prev,
      subsurfaceUtilities: true,
      buildingGlassOpacity: 0.3,
    }));
  };

  // Reset Demo to Default SIH 26011 State
  const handleResetDemo = async () => {
    try {
      const res = await fetch('/api/reset-demo', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setUnits(MOCK_VOXEL_UNITS);
      }
    } catch (e) {
      setUnits(MOCK_VOXEL_UNITS);
    }
    handleScenarioOverview();
  };

  // Ingested Units Callback
  const handleUnitsIngested = (newUnits: VoxelUnit[]) => {
    setUnits(prev => {
      const map = new Map<string, VoxelUnit>();
      prev.forEach(u => map.set(u.id, u));
      newUnits.forEach(u => map.set(u.id, u));
      return Array.from(map.values());
    });

    if (newUnits.length > 0) {
      setSelectedUnit(newUnits[0]);
      if (newUnits[0].floor) {
        setActiveFloorSlice(newUnits[0].floor);
        setIsExploded(true);
      }
    }
  };

  // Mutation Success Callback
  const handleMutationSuccess = (updatedUnit: VoxelUnit, block: MutationBlock) => {
    setUnits(prev => prev.map(u => u.id === updatedUnit.id ? updatedUnit : u));
    if (selectedUnit && selectedUnit.id === updatedUnit.id) {
      setSelectedUnit(updatedUnit);
    }
  };

  // Open Spatial Deed Modal
  const handleOpenSpatialDeed = (unit: VoxelUnit) => {
    setActiveDeedUnit(unit);
    setIsSpatialDeedModalOpen(true);
  };

  // Open Title Mutation DAG Modal
  const handleOpenMutationDag = (unit: VoxelUnit) => {
    setActiveMutationUnit(unit);
    setIsMutationDagModalOpen(true);
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#070B14] text-[#E5E7EB] overflow-hidden select-none font-sans">
      {/* 1. Top Clean 56px Presentation Header */}
      <header 
        id="top-presentation-header"
        className="h-14 bg-slate-900/90 border-b border-white/10 backdrop-blur-md px-4 flex items-center justify-between shrink-0 z-20"
      >
        {/* Project Branding & Cadastre Badge */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-md shadow-cyan-500/25 border border-cyan-400/40">
            <Box className="w-4 h-4 text-slate-950 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white tracking-tight">
                GeoVoxel-3D
              </h1>
              <span className="hidden sm:inline-block text-[11px] font-medium text-cyan-400 font-mono">
                3D-ULPIN & Vertical Cadastre
              </span>
              <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                <ShieldCheck className="w-3 h-3 text-cyan-400" />
                SIH PS 26011
              </span>
            </div>
            <p className="text-[10px] text-white/50 font-mono hidden sm:block">
              Plot 42/B, Sector 9 • CSN-88219 • EPSG:32643
            </p>
          </div>
        </div>

        {/* Center: Three 1-Click Presentation Scenario Presets */}
        <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-xl border border-white/10 shadow-inner">
          {/* Preset 1: Overview */}
          <button
            id="btn-story-overview"
            onClick={handleScenarioOverview}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition active:scale-95 ${
              activeStory === 'overview'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>1. Overview</span>
          </button>

          {/* Preset 2: Floor 4 Conflict */}
          <button
            id="btn-story-floor4-conflict"
            onClick={handleScenarioFloor4Conflict}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition active:scale-95 ${
              activeStory === 'conflict'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                : 'text-white/70 hover:text-amber-300 hover:bg-amber-500/10'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>2. Floor 4 Conflict</span>
          </button>

          {/* Preset 3: Underground Utilities */}
          <button
            id="btn-story-utilities"
            onClick={handleScenarioUndergroundUtilities}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition active:scale-95 ${
              activeStory === 'utilities'
                ? 'bg-purple-500 text-white shadow-md shadow-purple-500/30'
                : 'text-white/70 hover:text-purple-300 hover:bg-purple-500/10'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>3. Underground Utilities</span>
          </button>
        </div>

        {/* Right Side: Data Ingest, Simulate Conflict & Reset */}
        <div className="flex items-center gap-2">
          {/* Data Ingestion Pipeline Button */}
          <button
            id="btn-open-ingest-modal"
            onClick={() => setIsDataIngestModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-400/30 text-xs font-bold font-mono flex items-center gap-1.5 shadow-sm transition active:scale-95"
          >
            <UploadCloud className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Ingest CAD/GIS</span>
            <span className="sm:hidden">Ingest</span>
          </button>

          {/* Simulate Conflict Button */}
          <button
            id="btn-simulate-conflict-header"
            onClick={() => setIsEncroachmentModalOpen(true)}
            className="px-3 py-1.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white text-xs font-bold font-mono flex items-center gap-1.5 shadow-lg shadow-red-600/30 border border-red-400/50 transition active:scale-95 animate-pulse"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-white" />
            <span className="hidden sm:inline">Conflict Proof</span>
            <span className="sm:hidden">Conflict</span>
          </button>
        </div>
      </header>

      {/* 2. Main 3D Canvas Viewport */}
      <main className="relative flex-1 w-full h-full overflow-hidden bg-radial-dark">
        <GeoVoxelCanvas
          units={units}
          selectedUnit={selectedUnit}
          onSelectUnit={setSelectedUnit}
          hoveredUnit={hoveredUnit}
          setHoveredUnit={setHoveredUnit}
          layers={layers}
          activeFloorSlice={activeFloorSlice}
          isExploded={isExploded}
          explodedOffset={explodedOffset}
          currentRole={currentRole}
          onTriggerEncroachmentModal={() => setIsEncroachmentModalOpen(true)}
        />

        {/* Floating Bottom-Left Minimal Control Overlay */}
        <div 
          id="bottom-left-controls-widget"
          className="absolute bottom-4 left-4 z-20 flex items-center gap-2 p-2 bg-slate-900/85 backdrop-blur-md rounded-xl border border-white/15 shadow-2xl"
        >
          {/* Explode Building Toggle */}
          <button
            id="btn-toggle-explode"
            onClick={() => setIsExploded(!isExploded)}
            className={`px-3 py-2 rounded-lg text-xs font-mono font-bold flex items-center gap-2 transition shadow-sm ${
              isExploded 
                ? 'bg-cyan-500 text-slate-950 shadow-cyan-500/30' 
                : 'bg-white/10 text-white/80 hover:bg-white/15 hover:text-white'
            }`}
          >
            <Split className="w-3.5 h-3.5" />
            <span>EXPLODE BUILDING: {isExploded ? 'ON' : 'OFF'}</span>
          </button>

          {/* Quick Floor Dropdown Selector */}
          <div className="relative flex items-center bg-white/10 rounded-lg border border-white/10 px-2 py-1">
            <Building2 className="w-3.5 h-3.5 text-cyan-400 mr-1.5" />
            <select
              id="select-floor-slice"
              value={activeFloorSlice !== null ? activeFloorSlice.toString() : 'ALL'}
              onChange={(e) => {
                const val = e.target.value;
                if (val === 'ALL') {
                  setActiveFloorSlice(null);
                } else {
                  const floorNum = parseInt(val, 10);
                  setActiveFloorSlice(floorNum);
                }
              }}
              className="bg-transparent text-xs font-mono font-semibold text-white outline-none cursor-pointer pr-2"
            >
              <option value="ALL" className="bg-slate-900 text-white">Show All Floors</option>
              <option value="10" className="bg-slate-900 text-white">10F (Penthouse)</option>
              <option value="4" className="bg-slate-900 text-white">Floor 4 (Conflict Zone)</option>
              <option value="0" className="bg-slate-900 text-white">Ground (Retail Arcade)</option>
              <option value="-1" className="bg-slate-900 text-white">Basement -1 (Utilities)</option>
              <option value="-2" className="bg-slate-900 text-white">Basement -2 (Substation)</option>
            </select>
          </div>

          {/* Reset Demo / Overview Button */}
          <button
            id="btn-reset-view"
            onClick={handleResetDemo}
            title="Reset to Full SIH Demo State"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition flex items-center gap-1 text-xs font-mono"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Reset</span>
          </button>
        </div>

        {/* Compact 320px Slide-in Property Inspector (When Unit Selected) */}
        {selectedUnit && (
          <PropertyInspector
            unit={selectedUnit}
            onClose={() => setSelectedUnit(null)}
            onOpenSpatialDeed={handleOpenSpatialDeed}
            onOpenMutationDag={handleOpenMutationDag}
            onTriggerEncroachmentModal={() => setIsEncroachmentModalOpen(true)}
            currentRole={currentRole}
          />
        )}
      </main>

      {/* 3. Bottom Status Bar */}
      <BottomStatusBar activeVoxelsCount={units.length} />

      {/* 4. AI Hand Gesture Webcam HUD Controller */}
      <GestureController
        currentFloorSlice={activeFloorSlice}
        isExploded={isExploded}
        onSliceChange={(floor) => setActiveFloorSlice(floor)}
        onPinchExplode={(exploded) => setIsExploded(exploded)}
        onRotateY={(deltaTheta) => {
          window.dispatchEvent(
            new CustomEvent('gesture-rotate-y', { detail: { deltaTheta } })
          );
        }}
      />

      {/* 5. Interactive Modal Dialogs */}
      {/* CAD/GIS Ingestion Pipeline Modal */}
      <DataIngestModal
        isOpen={isDataIngestModalOpen}
        onClose={() => setIsDataIngestModalOpen(false)}
        onUnitsIngested={handleUnitsIngested}
      />

      {/* Encroachment Conflict Inspection Modal */}
      <EncroachmentModal
        isOpen={isEncroachmentModalOpen}
        onClose={() => setIsEncroachmentModalOpen(false)}
      />

      {/* 3D Spatial Deed Certificate Modal */}
      <SpatialDeedModal
        unit={activeDeedUnit}
        isOpen={isSpatialDeedModalOpen}
        onClose={() => setIsSpatialDeedModalOpen(false)}
      />

      {/* Title Mutation DAG Modal */}
      <MutationDagModal
        unit={activeMutationUnit}
        isOpen={isMutationDagModalOpen}
        onClose={() => setIsMutationDagModalOpen(false)}
        onMutationSuccess={handleMutationSuccess}
      />
    </div>
  );
}
