import React, { useState } from 'react';
import { 
  Layers, 
  Eye, 
  EyeOff, 
  UploadCloud, 
  Sliders, 
  Sparkles, 
  FileCode, 
  CheckCircle, 
  Loader2, 
  Box, 
  Split, 
  Compass, 
  Flame, 
  Cpu, 
  ShieldAlert, 
  FolderDown,
  Activity,
  Globe,
  Map as MapIcon,
  ShieldCheck,
  Building2,
  Mountain
} from 'lucide-react';
import { LayerState, DroneIngestItem, BasemapMode } from '../types/gis';
import { getCesiumTokenInfo } from '../config/cesium';

interface LeftToolsPanelProps {
  layers: LayerState;
  onToggleLayer: (layerKey: keyof LayerState, value?: any) => void;
  activeFloorSlice: number | null;
  onChangeFloorSlice: (floor: number | null) => void;
  isExploded: boolean;
  onToggleExploded: () => void;
  explodedOffset: number;
  onChangeExplodedOffset: (offset: number) => void;
}

export const LeftToolsPanel: React.FC<LeftToolsPanelProps> = ({
  layers,
  onToggleLayer,
  activeFloorSlice,
  onChangeFloorSlice,
  isExploded,
  onToggleExploded,
  explodedOffset,
  onChangeExplodedOffset,
}) => {
  const [activeTab, setActiveTab] = useState<'layers' | 'slicer' | 'ingest'>('layers');
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [ingestItems, setIngestItems] = useState<DroneIngestItem[]>([
    {
      id: 'ing-1',
      fileName: 'Apex_Horizon_BIM_LOD400.ifc',
      fileSize: '42.8 MB',
      fileType: 'ifc',
      status: 'COMPLETE',
      progress: 100,
      extractedVoxelsCount: 48,
      timestamp: 'Today, 11:20 AM',
    },
    {
      id: 'ing-2',
      fileName: 'Drone_LiDAR_Scan_Zone43N.las',
      fileSize: '118.4 MB',
      fileType: 'las',
      status: 'COMPLETE',
      progress: 100,
      extractedVoxelsCount: 4500,
      timestamp: 'Today, 09:45 AM',
    },
  ]);
  const [isProcessingUpload, setIsProcessingUpload] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState('');

  // Handle mock file drop or selection
  const simulateFileUpload = (fileType: 'dxf' | 'ifc' | 'las' = 'dxf') => {
    setIsProcessingUpload(true);
    const newId = `ing-${Date.now()}`;
    const fileName = fileType === 'dxf' 
      ? 'Cadastral_Plot_42B_Survey.dxf'
      : fileType === 'ifc' 
      ? 'Architectural_Framing_LOD350.ifc' 
      : 'UAV_Pointcloud_Dense.las';

    const newItem: DroneIngestItem = {
      id: newId,
      fileName,
      fileSize: '24.6 MB',
      fileType,
      status: 'QUEUED',
      progress: 10,
      timestamp: 'Just now',
    };

    setIngestItems((prev) => [newItem, ...prev]);

    // Simulated progress pipeline
    setUploadStatusText('Parsing 3D geometry vertices...');
    setTimeout(() => {
      setIngestItems((prev) =>
        prev.map((it) => (it.id === newId ? { ...it, status: 'PARSING', progress: 40 } : it))
      );
      setUploadStatusText('Extracting Footprints via YOLOv8-Seg...');
    }, 900);

    setTimeout(() => {
      setIngestItems((prev) =>
        prev.map((it) =>
          it.id === newId ? { ...it, status: 'EXTRACTING_FOOTPRINTS', progress: 75 } : it
        )
      );
      setUploadStatusText('Running PostGIS ST_3DIntersects topology check...');
    }, 1800);

    setTimeout(() => {
      setIngestItems((prev) =>
        prev.map((it) =>
          it.id === newId
            ? { ...it, status: 'COMPLETE', progress: 100, extractedVoxelsCount: 16 }
            : it
        )
      );
      setIsProcessingUpload(false);
      setUploadStatusText('');
    }, 2800);
  };

  const floorsList = [
    { num: 10, label: '10F' },
    { num: 9, label: '9F' },
    { num: 8, label: '8F' },
    { num: 7, label: '7F' },
    { num: 6, label: '6F' },
    { num: 5, label: '5F' },
    { num: 4, label: '4F' },
    { num: 3, label: '3F' },
    { num: 2, label: '2F' },
    { num: 1, label: '1F' },
    { num: 0, label: 'G' },
    { num: -1, label: 'B1' },
    { num: -2, label: 'B2' },
  ];

  return (
    <aside className="w-72 sm:w-80 h-full glass-panel flex flex-col z-20 shrink-0 select-none overflow-hidden shadow-xl border-r border-white/10">
      {/* Top Section Tab Selector */}
      <div className="p-3 border-b border-white/10">
        <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded-lg border border-white/10">
          <button
            id="tab-layers-btn"
            onClick={() => setActiveTab('layers')}
            className={`py-1.5 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'layers'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-white/50 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>GIS Layers</span>
          </button>

          <button
            id="tab-slicer-btn"
            onClick={() => setActiveTab('slicer')}
            className={`py-1.5 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'slicer'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-white/50 hover:text-white'
            }`}
          >
            <Split className="w-3.5 h-3.5" />
            <span>3D Slicer</span>
          </button>

          <button
            id="tab-ingest-btn"
            onClick={() => setActiveTab('ingest')}
            className={`py-1.5 rounded text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'ingest'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-white/50 hover:text-white'
            }`}
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>BIM / Ingest</span>
          </button>
        </div>
      </div>

      {/* Main Tab Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* TAB 1: GIS LAYERS */}
        {activeTab === 'layers' && (
          <div className="space-y-3.5 animate-in fade-in duration-150">
            {/* Cesium Ion Authentication & Status Banner */}
            <div className="p-3 rounded bg-cyan-950/40 border border-cyan-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                  <Globe className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                  <span>Cesium Ion 3D Maps</span>
                </div>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                  <ShieldCheck className="w-2.5 h-2.5" />
                  KEY ACTIVE
                </span>
              </div>
              <div className="text-[10px] font-mono text-white/60 space-y-0.5">
                <div className="flex justify-between">
                  <span>Ion Account:</span>
                  <span className="text-white font-bold">{getCesiumTokenInfo().accountId}</span>
                </div>
                <div className="flex justify-between">
                  <span>Active Asset:</span>
                  <span className="text-cyan-300">Cesium World Imagery (ID 2)</span>
                </div>
              </div>
            </div>

            {/* Basemap Mode Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white/50 px-1">
                <span>Cesium Basemap Style</span>
                <MapIcon className="w-3 h-3 text-cyan-400" />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  id="basemap-satellite"
                  onClick={() => onToggleLayer('basemapMode', 'cesium-satellite')}
                  className={`p-2 rounded text-left transition-all border ${
                    layers.basemapMode === 'cesium-satellite'
                      ? 'bg-cyan-500/20 border-cyan-500 text-white shadow-sm'
                      : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="text-[11px] font-bold">Satellite 3D</div>
                  <div className="text-[9px] font-mono text-white/40">Cesium High-Res</div>
                </button>

                <button
                  id="basemap-dark"
                  onClick={() => onToggleLayer('basemapMode', 'cesium-dark')}
                  className={`p-2 rounded text-left transition-all border ${
                    layers.basemapMode === 'cesium-dark'
                      ? 'bg-cyan-500/20 border-cyan-500 text-white shadow-sm'
                      : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="text-[11px] font-bold">Dark Tactical</div>
                  <div className="text-[9px] font-mono text-white/40">PostGIS Vector</div>
                </button>

                <button
                  id="basemap-cadastral"
                  onClick={() => onToggleLayer('basemapMode', 'bhu-naksha')}
                  className={`p-2 rounded text-left transition-all border ${
                    layers.basemapMode === 'bhu-naksha'
                      ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-sm'
                      : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="text-[11px] font-bold text-emerald-300">Bhu-Naksha</div>
                  <div className="text-[9px] font-mono text-white/40">Cadastral Parcels</div>
                </button>

                <button
                  id="basemap-lidar"
                  onClick={() => onToggleLayer('basemapMode', 'lidar-elevation')}
                  className={`p-2 rounded text-left transition-all border ${
                    layers.basemapMode === 'lidar-elevation'
                      ? 'bg-amber-500/20 border-amber-500 text-white shadow-sm'
                      : 'bg-white/5 border-white/5 text-white/60 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="text-[11px] font-bold text-amber-300">LiDAR Contour</div>
                  <div className="text-[9px] font-mono text-white/40">DEM Relief</div>
                </button>
              </div>
            </div>

            {/* Cesium Satellite Opacity Slider */}
            {layers.basemapMode === 'cesium-satellite' && (
              <div className="p-2.5 rounded bg-white/5 border border-white/5 space-y-1.5 animate-in fade-in duration-100">
                <div className="flex justify-between text-[11px] text-white/70">
                  <span>Satellite Draping Opacity</span>
                  <span className="font-mono text-cyan-400">
                    {Math.round(layers.cesiumSatelliteOpacity * 100)}%
                  </span>
                </div>
                <input
                  id="slider-satellite-opacity"
                  type="range"
                  min="0.2"
                  max="1.0"
                  step="0.05"
                  value={layers.cesiumSatelliteOpacity}
                  onChange={(e) =>
                    onToggleLayer('cesiumSatelliteOpacity', parseFloat(e.target.value))
                  }
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            )}

            {/* Layer Item: Cesium OSM 3D Buildings (Asset 96188) */}
            <div className="flex items-center justify-between p-2.5 rounded bg-white/5 border border-white/5 hover:border-white/10 transition-all">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
                  <Building2 className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-white">
                    Cesium 3D Context
                  </div>
                  <div className="text-[10px] text-white/40">
                    OSM Surrounding Buildings (Asset 96188)
                  </div>
                </div>
              </div>
              <button
                id="toggle-cesium-buildings"
                onClick={() => onToggleLayer('cesiumSurroundingBuildings')}
                className={`w-8 h-4 rounded-full transition-colors relative ${
                  layers.cesiumSurroundingBuildings ? 'bg-blue-500' : 'bg-white/10'
                }`}
              >
                <span
                  className={`block w-2 h-2 rounded-full bg-white transition-transform ${
                    layers.cesiumSurroundingBuildings ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wider text-white/40 px-1 pt-1">
              Cadastral & Digital Twin Layers
            </h3>

            {/* Layer Item: 2D Cadastral Base (Bhu-Naksha) */}
            <div className="flex items-center justify-between p-2.5 rounded bg-white/5 border border-white/5 hover:border-white/10 transition-all">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Compass className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-white">
                    2D Cadastral Base
                  </div>
                  <div className="text-[10px] text-white/40">
                    Bhu-Naksha & Survey Beacons
                  </div>
                </div>
              </div>
              <button
                id="toggle-layer-cadastral"
                onClick={() => onToggleLayer('cadastralBase')}
                className={`w-8 h-4 rounded-full transition-colors relative ${
                  layers.cadastralBase ? 'bg-emerald-500' : 'bg-white/10'
                }`}
              >
                <span
                  className={`block w-2 h-2 rounded-full bg-white transition-transform ${
                    layers.cadastralBase ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Layer Item: 3D LiDAR Point Cloud */}
            <div className="flex items-center justify-between p-2.5 rounded bg-cyan-500/10 border border-cyan-500/20 hover:border-cyan-500/40 transition-all">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-cyan-400">
                    3D LiDAR Mesh
                  </div>
                  <div className="text-[10px] text-cyan-200/50">
                    4,500 Dense Scan Points
                  </div>
                </div>
              </div>
              <button
                id="toggle-layer-lidar"
                onClick={() => onToggleLayer('lidarPointCloud')}
                className={`w-8 h-4 rounded-full transition-colors relative ${
                  layers.lidarPointCloud ? 'bg-cyan-500' : 'bg-white/10'
                }`}
              >
                <span
                  className={`block w-2 h-2 rounded-full bg-white transition-transform ${
                    layers.lidarPointCloud ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Layer Item: Sub-Surface Utilities */}
            <div className={`flex items-center justify-between p-2.5 rounded transition-all ${
              layers.subsurfaceUtilities
                ? 'bg-amber-500/10 border border-amber-500/20'
                : 'bg-white/5 border border-white/5 opacity-60'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Activity className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-white">
                    Sub-surface (Utilities)
                  </div>
                  <div className="text-[10px] text-white/40">
                    Gas, Water & 33kV Power
                  </div>
                </div>
              </div>
              <button
                id="toggle-layer-subsurface"
                onClick={() => onToggleLayer('subsurfaceUtilities')}
                className={`w-8 h-4 rounded-full transition-colors relative ${
                  layers.subsurfaceUtilities ? 'bg-amber-500' : 'bg-white/10'
                }`}
              >
                <span
                  className={`block w-2 h-2 rounded-full bg-white transition-transform ${
                    layers.subsurfaceUtilities ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Layer Item: Common Property Units (CPU) */}
            <div className="flex items-center justify-between p-2.5 rounded bg-white/5 border border-white/5 hover:border-white/10 transition-all">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Cpu className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-white">
                    Common Units (CPU)
                  </div>
                  <div className="text-[10px] text-white/40">
                    Elevator Shafts & Lobbies
                  </div>
                </div>
              </div>
              <button
                id="toggle-layer-cpu"
                onClick={() => onToggleLayer('commonPropertyUnits')}
                className={`w-8 h-4 rounded-full transition-colors relative ${
                  layers.commonPropertyUnits ? 'bg-amber-500' : 'bg-white/10'
                }`}
              >
                <span
                  className={`block w-2 h-2 rounded-full bg-white transition-transform ${
                    layers.commonPropertyUnits ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Layer Item: Tax Deficit Heatmap */}
            <div className="flex items-center justify-between p-2.5 rounded bg-white/5 border border-white/5 hover:border-white/10 transition-all">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <Flame className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-white">
                    Tax Deficit Heatmap
                  </div>
                  <div className="text-[10px] text-white/40">
                    Municipal Assessment
                  </div>
                </div>
              </div>
              <button
                id="toggle-layer-tax"
                onClick={() => onToggleLayer('taxDeficitHeatmap')}
                className={`w-8 h-4 rounded-full transition-colors relative ${
                  layers.taxDeficitHeatmap ? 'bg-rose-500' : 'bg-white/10'
                }`}
              >
                <span
                  className={`block w-2 h-2 rounded-full bg-white transition-transform ${
                    layers.taxDeficitHeatmap ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Glass Facade Opacity Control */}
            <div className="p-3 rounded bg-white/5 border border-white/5 space-y-2">
              <div className="flex justify-between text-xs text-white/70">
                <span>Voxel Glass Opacity</span>
                <span className="font-mono text-cyan-400">
                  {Math.round(layers.buildingGlassOpacity * 100)}%
                </span>
              </div>
              <input
                id="slider-glass-opacity"
                type="range"
                min="0.1"
                max="1.0"
                step="0.05"
                value={layers.buildingGlassOpacity}
                onChange={(e) =>
                  onToggleLayer('buildingGlassOpacity', parseFloat(e.target.value))
                }
                className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>
        )}

        {/* TAB 2: 3D SLICER & EXPLODED VIEW */}
        {activeTab === 'slicer' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white/40 px-1">
              Volumetric Slicing
            </h3>

            {/* Exploded View Control */}
            <div className="p-3 rounded bg-white/5 border border-white/5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Split className="w-4 h-4 text-cyan-400" />
                    <span>Exploded Vertical View</span>
                  </div>
                  <div className="text-[10px] text-white/40 font-mono">
                    Separate floors for vertical inspection
                  </div>
                </div>

                <button
                  id="btn-toggle-exploded-view"
                  onClick={onToggleExploded}
                  className={`px-3 py-1.5 rounded text-xs font-bold font-mono transition-all ${
                    isExploded
                      ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/30'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {isExploded ? 'EXPLODED ON' : 'EXPLODE'}
                </button>
              </div>

              {isExploded && (
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <div className="flex justify-between text-[11px] text-white/60 font-mono">
                    <span>Vertical Gap</span>
                    <span className="text-cyan-400 font-bold">{explodedOffset.toFixed(1)}x</span>
                  </div>
                  <input
                    id="slider-exploded-gap"
                    type="range"
                    min="1.0"
                    max="4.0"
                    step="0.2"
                    value={explodedOffset}
                    onChange={(e) => onChangeExplodedOffset(parseFloat(e.target.value))}
                    className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                </div>
              )}
            </div>

            {/* Floor Slicing Selector */}
            <div className="p-3 rounded bg-white/5 border border-white/5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-white">
                <span>Floor Level Selector</span>
                <button
                  onClick={() => onChangeFloorSlice(null)}
                  className="text-[10px] font-mono text-cyan-400 hover:underline"
                >
                  Show All Floors
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {floorsList.map((f) => {
                  const isSelected = activeFloorSlice === f.num;
                  return (
                    <button
                      key={f.num}
                      id={`btn-slice-floor-${f.num}`}
                      onClick={() => onChangeFloorSlice(isSelected ? null : f.num)}
                      className={`py-1.5 px-2 rounded text-xs font-mono font-semibold transition-all ${
                        isSelected
                          ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                          : f.num < 0
                          ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20'
                          : 'bg-white/5 text-white/80 hover:bg-white/10'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>

              {/* Slider Representation */}
              <div className="pt-2">
                <div className="flex justify-between text-[10px] text-white/40 font-mono mb-1">
                  <span>B2 (-6.0m)</span>
                  <span className="text-white font-bold">
                    {activeFloorSlice === null ? 'All Floors Visible' : `Clipping ≤ ${activeFloorSlice}`}
                  </span>
                  <span>10F (+34.0m)</span>
                </div>
                <input
                  id="slider-vertical-floor-clip"
                  type="range"
                  min="-2"
                  max="10"
                  step="1"
                  value={activeFloorSlice === null ? 10 : activeFloorSlice}
                  onChange={(e) => onChangeFloorSlice(parseInt(e.target.value, 10))}
                  className="w-full h-1 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DRONE & BIM INGESTION STUDIO */}
        {activeTab === 'ingest' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white/40 px-1">
              Data Ingestion
            </h3>

            {/* Drag and Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFile(false);
                simulateFileUpload('dxf');
              }}
              className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                isDraggingFile
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-white/10 hover:border-cyan-500/40 bg-white/5'
              }`}
            >
              <div className="text-xs mb-2 text-white/60">
                Drop .dxf / .ifc / .las
              </div>
              <div className="h-1 w-full bg-white/10 rounded overflow-hidden">
                <div className="h-full bg-cyan-500" style={{ width: isProcessingUpload ? '75%' : '100%' }}></div>
              </div>
              <p className="text-[10px] mt-2 text-cyan-400 animate-pulse font-mono">
                {isProcessingUpload ? uploadStatusText : 'Extracting Footprints (YOLOv8)...'}
              </p>

              {/* Sample Upload Buttons */}
              <div className="mt-3 flex items-center justify-center gap-2">
                <button
                  id="btn-upload-sample-dxf"
                  onClick={() => simulateFileUpload('dxf')}
                  disabled={isProcessingUpload}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-mono text-cyan-300 border border-white/10"
                >
                  .DXF
                </button>
                <button
                  id="btn-upload-sample-ifc"
                  onClick={() => simulateFileUpload('ifc')}
                  disabled={isProcessingUpload}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-mono text-emerald-300 border border-white/10"
                >
                  .IFC
                </button>
                <button
                  id="btn-upload-sample-las"
                  onClick={() => simulateFileUpload('las')}
                  disabled={isProcessingUpload}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-mono text-amber-300 border border-white/10"
                >
                  .LAS
                </button>
              </div>
            </div>

            {/* Ingest History List */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono text-white/40 uppercase tracking-wider">
                Ingested Spatial Datasets
              </div>

              {ingestItems.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded bg-white/5 border border-white/5 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCode className="w-4 h-4 text-cyan-400" />
                      <span className="font-medium text-white truncate max-w-[160px]">
                        {item.fileName}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-white/40">
                      {item.fileSize}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" />
                      {item.status} ({item.extractedVoxelsCount} Voxels)
                    </span>
                    <span className="text-white/30">{item.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
