import React, { useState } from 'react';
import { 
  X, 
  Download, 
  Printer, 
  ShieldCheck, 
  QrCode, 
  Building, 
  MapPin, 
  Compass, 
  FileCheck, 
  CheckCircle,
  Copy,
  ExternalLink
} from 'lucide-react';
import { VoxelUnit } from '../types/gis';

interface SpatialDeedModalProps {
  unit: VoxelUnit | null;
  isOpen: boolean;
  onClose: () => void;
}

export const SpatialDeedModal: React.FC<SpatialDeedModalProps> = ({
  unit,
  isOpen,
  onClose,
}) => {
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  if (!isOpen || !unit) return null;

  const handlePrintOrDownload = () => {
    setDownloadSuccess(true);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150 select-none">
      <div className="relative w-full max-w-2xl bg-slate-950 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Controls */}
        <div className="p-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
              3D Geo-QR Spatial Title Deed Generator
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="btn-print-spatial-deed"
              onClick={handlePrintOrDownload}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold font-mono flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Deed Document Canvas */}
        <div className="p-6 overflow-y-auto bg-[#0a0e17] text-slate-200 font-sans space-y-5 border-x border-slate-900">
          {/* Official Emblem & Header */}
          <div className="text-center pb-4 border-b border-slate-800 space-y-1">
            <div className="inline-block px-3 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono font-bold">
              GOVERNMENT OF INDIA • MINISTRY OF RURAL DEVELOPMENT
            </div>
            <h1 className="text-lg font-bold tracking-tight text-white font-['Space_Grotesk']">
              DEPARTMENT OF LAND RESOURCES (DoLR)
            </h1>
            <p className="text-xs text-slate-400 font-mono">
              Unified 3D-ULPIN Vertical Spatial Property Deed Certificate
            </p>
          </div>

          {/* Deed Unique Identifier & Security Stamp */}
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-mono text-slate-400 uppercase block">
                Official 3D-ULPIN Unique Spatial Identifier
              </span>
              <span className="text-xs font-mono font-bold text-cyan-400 select-all">
                {unit.ulpin3D}
              </span>
            </div>

            {/* Generated Mock Geo-QR Matrix */}
            <div className="w-16 h-16 bg-white p-1 rounded-lg shrink-0 flex items-center justify-center shadow-lg">
              <QrCode className="w-14 h-14 text-slate-950" />
            </div>
          </div>

          {/* Core Deed Particulars Table */}
          <div className="border border-slate-800 rounded-xl overflow-hidden text-xs">
            <div className="grid grid-cols-2 bg-slate-900/90 p-2.5 border-b border-slate-800 font-mono">
              <span className="text-slate-400">Vertical Property Unit:</span>
              <span className="font-bold text-white">{unit.unitNumber}</span>
            </div>
            <div className="grid grid-cols-2 bg-slate-950/60 p-2.5 border-b border-slate-800 font-mono">
              <span className="text-slate-400">Cadastral Parcel / Parent Plot:</span>
              <span className="font-bold text-white">{unit.plotNumber} ({unit.cadastralSurveyNo})</span>
            </div>
            <div className="grid grid-cols-2 bg-slate-900/90 p-2.5 border-b border-slate-800 font-mono">
              <span className="text-slate-400">Plinth / MSL Elevation:</span>
              <span className="font-bold text-cyan-300">+{unit.plinthHeightM}m Plinth / +{unit.mslElevationM}m MSL</span>
            </div>
            <div className="grid grid-cols-2 bg-slate-950/60 p-2.5 border-b border-slate-800 font-mono">
              <span className="text-slate-400">Undivided Land Share (UDS):</span>
              <span className="font-bold text-amber-400">{unit.undividedLandSharePct}% (135.04 sq.m base)</span>
            </div>
            <div className="grid grid-cols-2 bg-slate-900/90 p-2.5 border-b border-slate-800 font-mono">
              <span className="text-slate-400">Carpet / Super Built-up Area:</span>
              <span className="font-bold text-emerald-400">{unit.carpetAreaSqFt} sq.ft / {unit.builtUpAreaSqFt} sq.ft</span>
            </div>
            <div className="grid grid-cols-2 bg-slate-950/60 p-2.5 font-mono">
              <span className="text-slate-400">Registered Title Holder (KYC):</span>
              <span className="font-bold text-white">{unit.ownerName} ({unit.ownerAadhaarMasked})</span>
            </div>
          </div>

          {/* Spatial Coordinates Polyhedral Bounding Surface */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono text-slate-400 uppercase flex items-center justify-between">
              <span>PostGIS 3D Polyhedral WKT Solid</span>
              <span className="text-emerald-400 font-bold">CRS: EPSG:32643</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[10px] text-cyan-300 overflow-x-auto leading-relaxed">
              {unit.postgisGeomText}
            </div>
          </div>

          {/* Digital Signature Cryptographic Verification */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <CheckCircle className="w-4 h-4" />
              <span>Signed by DoLR Cadastral Registrar</span>
            </div>
            <span>Hash: 0x8F92...B14C</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 text-center text-[11px] text-slate-400 font-mono">
          GeoVoxel-3D Spatial Deed Engine • Verified with PostGIS v3.4 & Smart India Hackathon Cadastre
        </div>
      </div>
    </div>
  );
};
