import React, { useState } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  ShieldCheck, 
  AlertTriangle, 
  FileText, 
  GitBranch, 
  Building, 
  Compass, 
  Ruler, 
  Layers, 
  UserCheck, 
  QrCode
} from 'lucide-react';
import { VoxelUnit, RoleType } from '../types/gis';

interface PropertyInspectorProps {
  unit: VoxelUnit | null;
  onClose: () => void;
  onOpenSpatialDeed: (unit: VoxelUnit) => void;
  onOpenMutationDag: (unit: VoxelUnit) => void;
  onTriggerEncroachmentModal: () => void;
  currentRole?: RoleType;
}

export const PropertyInspector: React.FC<PropertyInspectorProps> = ({
  unit,
  onClose,
  onOpenSpatialDeed,
  onOpenMutationDag,
  onTriggerEncroachmentModal,
}) => {
  const [copied, setCopied] = useState(false);

  if (!unit) return null;

  const handleCopyULPIN = () => {
    navigator.clipboard.writeText(unit.ulpin3D);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <aside 
      id="property-inspector-hud"
      className="absolute top-3 right-3 bottom-3 w-[320px] bg-slate-900/95 backdrop-blur-md rounded-xl border border-white/15 flex flex-col z-30 shadow-2xl animate-in slide-in-from-right-4 duration-200 select-none overflow-hidden"
    >
      {/* 1. Header */}
      <div className="p-3.5 border-b border-white/10 flex items-start justify-between gap-2 bg-white/5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
              <Building className="w-3 h-3" />
              {unit.unitType}
            </span>
            {unit.hasEncroachment ? (
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/50 flex items-center gap-0.5 animate-pulse">
                <AlertTriangle className="w-2.5 h-2.5" />
                DISPUTE
              </span>
            ) : (
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 flex items-center gap-0.5">
                <ShieldCheck className="w-2.5 h-2.5" />
                VERIFIED
              </span>
            )}
          </div>
          <h2 className="text-base font-bold text-white tracking-tight truncate">
            {unit.unitNumber}
          </h2>
          <p className="text-[11px] text-white/50 font-mono truncate">
            {unit.buildingName} • {unit.plotNumber}
          </p>
        </div>

        <button
          id="btn-close-property-inspector"
          onClick={onClose}
          className="p-1 rounded-md bg-white/5 hover:bg-white/15 text-white/60 hover:text-white transition border border-white/10 shrink-0"
          aria-label="Close Inspector"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 2. 3D-ULPIN Hash Pill */}
      <div className="p-3 border-b border-white/10 bg-slate-950/60">
        <div className="flex items-center justify-between text-[10px] font-mono text-cyan-400 mb-1 font-semibold">
          <span className="flex items-center gap-1">
            <QrCode className="w-3 h-3" />
            3D-ULPIN SPATIAL HASH
          </span>
          <span className="text-white/40">EPSG:32643</span>
        </div>
        <div className="flex items-center justify-between gap-1.5 p-2 rounded-lg bg-cyan-950/30 border border-cyan-500/30">
          <span className="text-[11px] font-mono font-bold text-cyan-200 tracking-tight break-all select-all leading-tight">
            {unit.ulpin3D}
          </span>
          <button
            id="btn-copy-3d-ulpin"
            onClick={handleCopyULPIN}
            title="Copy 3D-ULPIN to Clipboard"
            className="p-1 rounded bg-white/10 hover:bg-cyan-500 hover:text-slate-950 text-white/80 transition shrink-0"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* 3. Scrollable Body Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Encroachment Conflict Warning Card */}
        {unit.hasEncroachment && (
          <div 
            onClick={onTriggerEncroachmentModal}
            className="p-2.5 rounded-lg bg-red-950/60 border border-red-500/60 shadow-lg shadow-red-950/50 space-y-1.5 cursor-pointer hover:bg-red-900/60 transition group"
          >
            <div className="flex items-center justify-between text-xs font-bold text-red-300">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400 animate-bounce" />
                Volumetric Conflict
              </span>
              <span className="text-[10px] font-mono bg-red-500/30 px-1.5 py-0.2 rounded border border-red-400/80">
                1.4m OVERLAP
              </span>
            </div>
            <p className="text-[11px] text-white/80 leading-snug">
              Balcony penetrates Common Elevator Shaft (<strong className="text-red-300">CPU-CORE-02</strong>).
            </p>
            <div className="text-[10px] text-red-300 group-hover:text-red-200 font-mono font-bold flex items-center justify-end gap-1">
              <span>View ST_3DIntersects Proof →</span>
            </div>
          </div>
        )}

        {/* 2x2 Compact Metric Grid */}
        <div className="grid grid-cols-2 gap-2">
          {/* 1. Height (MSL) */}
          <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
            <div className="text-[10px] font-mono text-white/40 mb-0.5 flex items-center gap-1">
              <Compass className="w-3 h-3 text-cyan-400" />
              HEIGHT (MSL)
            </div>
            <div className="text-xs font-mono font-bold text-cyan-300">
              +{unit.mslElevationM}m
            </div>
            <div className="text-[10px] font-mono text-white/40">
              +{unit.plinthHeightM}m Plinth
            </div>
          </div>

          {/* 2. Carpet Area */}
          <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
            <div className="text-[10px] font-mono text-white/40 mb-0.5 flex items-center gap-1">
              <Ruler className="w-3 h-3 text-emerald-400" />
              CARPET AREA
            </div>
            <div className="text-xs font-mono font-bold text-emerald-400">
              {unit.carpetAreaSqFt.toLocaleString()} <span className="text-[10px] font-normal text-white/40">sq.ft</span>
            </div>
            <div className="text-[10px] font-mono text-white/40">
              {unit.carpetAreaSqM} sq.m
            </div>
          </div>

          {/* 3. Land Share (UDS) */}
          <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
            <div className="text-[10px] font-mono text-white/40 mb-0.5 flex items-center gap-1">
              <Layers className="w-3 h-3 text-amber-400" />
              LAND SHARE (UDS)
            </div>
            <div className="text-xs font-mono font-bold text-amber-400">
              {unit.undividedLandSharePct}%
            </div>
            <div className="text-[10px] font-mono text-white/40 truncate">
              of Plot 42/B
            </div>
          </div>

          {/* 4. Owner */}
          <div className="p-2.5 rounded-lg bg-white/5 border border-white/10">
            <div className="text-[10px] font-mono text-white/40 mb-0.5 flex items-center gap-1">
              <UserCheck className="w-3 h-3 text-purple-400" />
              OWNER (KYC)
            </div>
            <div className="text-xs font-bold text-white truncate" title={unit.ownerName}>
              {unit.ownerName}
            </div>
            <div className="text-[10px] font-mono text-emerald-400 font-medium">
              KYC Verified
            </div>
          </div>
        </div>

        {/* Cadastral & Tax Brief */}
        <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 space-y-1 text-[11px] font-mono">
          <div className="flex items-center justify-between text-white/60">
            <span>Survey No:</span>
            <span className="text-white font-bold">{unit.cadastralSurveyNo}</span>
          </div>
          <div className="flex items-center justify-between text-white/60">
            <span>Property Tax:</span>
            <span className={unit.taxStatus === 'PAID' ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
              {unit.taxStatus === 'PAID' ? 'PAID (NO DUES)' : `DEFICIT: ₹${unit.taxDeficitAmount?.toLocaleString('en-IN')}`}
            </span>
          </div>
          <div className="flex items-center justify-between text-white/60">
            <span>RERA Reg:</span>
            <span className="text-cyan-300 font-medium">{unit.reraRegNo}</span>
          </div>
        </div>
      </div>

      {/* 4. Action Buttons */}
      <div className="p-3 border-t border-white/10 bg-slate-950/60 space-y-2">
        <button
          id="btn-generate-3d-deed"
          onClick={() => onOpenSpatialDeed(unit)}
          className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-cyan-500/20 transition active:scale-[0.98] font-mono"
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Generate 3D Title Deed (PDF)</span>
        </button>

        <button
          id="btn-title-mutation-dag"
          onClick={() => onOpenMutationDag(unit)}
          className="w-full py-1.5 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center justify-center gap-1.5 border border-white/15 transition active:scale-[0.98] font-mono"
        >
          <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
          <span>Title Mutation (DAG)</span>
        </button>
      </div>
    </aside>
  );
};
