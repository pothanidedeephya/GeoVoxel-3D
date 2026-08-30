import React, { useState } from 'react';
import { 
  AlertTriangle, 
  X, 
  ShieldAlert, 
  Database, 
  MapPin, 
  FileWarning, 
  Download, 
  CheckCircle2, 
  ArrowRight, 
  Box,
  Layers,
  Sparkles
} from 'lucide-react';
import { SAMPLE_ENCROACHMENT } from '../data/mockGisData';

interface EncroachmentModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EncroachmentModal: React.FC<EncroachmentModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [issuedNotice, setIssuedNotice] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150 select-none">
      <div className="relative w-full max-w-3xl bg-slate-900 border-2 border-red-500/80 rounded-2xl shadow-2xl shadow-red-950/80 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Pulsing Red Warning Banner */}
        <div className="bg-gradient-to-r from-red-600 via-rose-600 to-red-700 p-4 text-white flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/30 border border-white/20 flex items-center justify-center animate-bounce">
              <AlertTriangle className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-black/40 text-red-200 border border-red-300/30">
                  SEVERITY: CRITICAL
                </span>
                <span className="text-xs font-mono text-red-100">
                  ST_3DIntersects True
                </span>
              </div>
              <h2 className="text-lg font-extrabold tracking-tight font-['Space_Grotesk']">
                ⚠️ Volumetric Conflict Detected!
              </h2>
            </div>
          </div>

          <button
            id="btn-close-encroachment-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-black/30 hover:bg-black/50 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Spatial Overlap Conflict Visualizer (Interactive SVG / Isometric 3D Wireframe) */}
          <div className="p-4 rounded-xl bg-slate-950 border border-red-500/40 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold text-red-400 flex items-center gap-1.5">
                <Box className="w-4 h-4" />
                3D Volumetric Overlap Breakdown
              </span>
              <span className="text-xs font-mono bg-red-500/20 text-red-300 px-2 py-0.5 rounded border border-red-500/40 font-bold animate-pulse">
                Overlap Volume: 6.72 m³
              </span>
            </div>

            {/* Isometric Diagram representation */}
            <div className="relative h-48 w-full bg-slate-900/90 rounded-lg border border-slate-800 flex items-center justify-center p-4">
              <svg viewBox="0 0 500 180" className="w-full h-full">
                {/* Grid Lines */}
                <path d="M 50 140 L 250 170 L 450 140 L 250 110 Z" fill="none" stroke="#1e293b" strokeWidth="1.5" />
                <path d="M 150 125 L 350 155" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
                
                {/* Common Property Shaft (CPU-CORE-02 in Amber) */}
                <polygon points="170,110 240,125 240,40 170,25" fill="rgba(245, 158, 11, 0.15)" stroke="#F59E0B" strokeWidth="2" />
                <polygon points="240,125 310,110 310,25 240,40" fill="rgba(245, 158, 11, 0.25)" stroke="#F59E0B" strokeWidth="2" />
                <polygon points="170,25 240,40 310,25 240,10" fill="rgba(245, 158, 11, 0.35)" stroke="#F59E0B" strokeWidth="2" />
                <text x="240" y="75" fill="#F59E0B" fontSize="10" fontFamily="monospace" textAnchor="middle" fontWeight="bold">
                  CPU-CORE-02 (Elevator)
                </text>

                {/* Flat 402 Unit Voxel (Electric Cyan) */}
                <polygon points="270,130 390,115 390,65 270,80" fill="rgba(0, 240, 255, 0.12)" stroke="#00F0FF" strokeWidth="1.5" />
                <polygon points="270,80 390,65 340,45 220,60" fill="rgba(0, 240, 255, 0.18)" stroke="#00F0FF" strokeWidth="1.5" />
                <text x="340" y="95" fill="#00F0FF" fontSize="10" fontFamily="monospace" textAnchor="middle">
                  Flat 402 Voxel
                </text>

                {/* Overlap Intersection Volume (Crimson Overlap Box) */}
                <polygon points="240,105 285,95 285,60 240,70" fill="rgba(239, 68, 68, 0.6)" stroke="#EF4444" strokeWidth="2.5" />
                <polygon points="240,70 285,60 265,48 220,58" fill="rgba(239, 68, 68, 0.75)" stroke="#EF4444" strokeWidth="2.5" />
                <line x1="240" y1="105" x2="240" y2="70" stroke="#FF4444" strokeWidth="2" strokeDasharray="2 2" />

                {/* Dimensional Callout Arrows */}
                <path d="M 285 55 L 315 40" stroke="#EF4444" strokeWidth="1.5" markerEnd="url(#arrow)" />
                <text x="330" y="38" fill="#EF4444" fontSize="11" fontFamily="monospace" fontWeight="bold">
                  1.4m Encroachment Overlap
                </text>
              </svg>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs font-mono">
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">PENETRATION DEPTH</span>
                <span className="text-red-400 font-bold text-sm">1.40 meters</span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">AFFECTED CORE</span>
                <span className="text-amber-400 font-bold text-sm">CPU-CORE-02</span>
              </div>
              <div className="p-2 rounded bg-slate-900 border border-slate-800">
                <span className="text-slate-400 block text-[10px]">VOLUMETRIC BREACH</span>
                <span className="text-red-400 font-bold text-sm">6.72 m³</span>
              </div>
            </div>
          </div>

          {/* PostGIS Query & Bounding Box Coordinates */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-cyan-400 font-bold flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                PostGIS 3D Topology Assertion Log
              </span>
              <span className="text-slate-400 text-[10px]">
                Calculated in 0.038s
              </span>
            </div>

            <pre className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-emerald-400 overflow-x-auto">
              <code>{SAMPLE_ENCROACHMENT.postgisQuery}</code>
            </pre>
          </div>

          {/* Legal Violation & Penal Action */}
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs">
            <div className="font-bold text-white flex items-center gap-1.5">
              <FileWarning className="w-4 h-4 text-amber-400" />
              <span>Legal Infringement & Statutory Notice</span>
            </div>
            <p className="text-slate-300 text-[11px]">
              <strong>Violation:</strong> {SAMPLE_ENCROACHMENT.violationCode}
            </p>
            <p className="text-slate-400 text-[11px]">
              <strong>Recommended Action:</strong> {SAMPLE_ENCROACHMENT.recommendedAction}
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-semibold transition"
          >
            Dismiss View
          </button>

          <div className="flex items-center gap-2">
            <button
              id="btn-issue-cease-desist"
              onClick={() => setIssuedNotice(true)}
              disabled={issuedNotice}
              className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-all ${
                issuedNotice
                  ? 'bg-emerald-600 text-white'
                  : 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-950/60'
              }`}
            >
              {issuedNotice ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Enforcement Notice Dispatched (DAG #8812)</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  <span>Generate Statutory Cease & Desist Notice</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
