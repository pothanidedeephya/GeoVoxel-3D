import React, { useState } from 'react';
import { 
  X, 
  UploadCloud, 
  FileCode, 
  FileText, 
  Layers, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Box, 
  Database, 
  Sparkles, 
  Cpu, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { VoxelUnit } from '../types/gis';

interface DataIngestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnitsIngested: (units: VoxelUnit[]) => void;
}

export const DataIngestModal: React.FC<DataIngestModalProps> = ({
  isOpen,
  onClose,
  onUnitsIngested,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<'dxf' | 'geojson' | 'pdf' | 'las'>('dxf');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customFloor, setCustomFloor] = useState<number>(4);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [ingestLog, setIngestLog] = useState<string[]>([]);
  const [successResult, setSuccessResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const pipelineSteps = [
    { label: 'File Ingest & Validation', desc: 'Validates file headers, CRC, and coordinate reference system (EPSG:32643).' },
    { label: '2D Parsing & Boundary Extraction', desc: 'Extracts LINE, LWPOLYLINE, ARC vectors and isolates closed boundary loops.' },
    { label: '3D Volumetric Extrusion', desc: 'Extrudes polygon floors with 3.2m height offset and MSL elevation reference.' },
    { label: '3D Topology Validation', desc: 'Runs PostGIS ST_3DIntersects and containment verification against parcel CSN-88219.' },
    { label: 'Deterministic 3D-ULPIN Generation', desc: 'Computes SHA-256 spatial hash: STATE-DISTRICT-PARCEL-BLDG-FLOOR-UNIT-HASH.' },
    { label: 'PostGIS Spatial Commit', desc: 'Commits polyhedralsurface geometries and owner RRR rights to spatial database.' },
  ];

  const handleRunIngestion = async () => {
    setIsProcessing(true);
    setErrorMsg(null);
    setSuccessResult(null);
    setCurrentStep(1);
    setIngestLog([`[INGEST] Initializing ingestion pipeline for ${selectedFormat.toUpperCase()}...`]);

    try {
      // Step 1: Ingest
      await new Promise(r => setTimeout(r, 600));
      setCurrentStep(2);
      setIngestLog(prev => [...prev, `[PARSER] Parsing geometry vectors from ${selectedFile ? selectedFile.name : `preset_${selectedFormat}_dataset`}.`]);

      // Step 2: 2D Extraction
      await new Promise(r => setTimeout(r, 700));
      setCurrentStep(3);
      setIngestLog(prev => [...prev, `[EXTRUSION] Extruding 2D polylines into 3D voxels (Floor ${customFloor}, +${(14.2 + (customFloor - 1) * 3.2).toFixed(1)}m plinth).`]);

      // Real API Call to Backend
      const endpoint = `/api/upload/${selectedFormat}`;
      let response: Response;

      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('floor', customFloor.toString());
        response = await fetch(endpoint, { method: 'POST', body: formData });
      } else {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: `sample_cadastre_${selectedFormat}.${selectedFormat}`,
            floor: customFloor,
            content: selectedFormat === 'geojson' ? JSON.stringify({
              type: 'FeatureCollection',
              features: [
                { type: 'Feature', properties: { name: `Ingested Unit ${customFloor}01`, floor: customFloor, areaSqFt: 1450 }, geometry: { type: 'Polygon', coordinates: [[[0,0], [10,0], [10,10], [0,10], [0,0]]] } }
              ]
            }) : '0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF',
          }),
        });
      }

      // Step 4: Topology
      await new Promise(r => setTimeout(r, 600));
      setCurrentStep(4);
      setIngestLog(prev => [...prev, `[TOPOLOGY] Executing ST_3DIntersects collision test across all vertical parcel nodes.`]);

      // Step 5: 3D-ULPIN
      await new Promise(r => setTimeout(r, 600));
      setCurrentStep(5);
      setIngestLog(prev => [...prev, `[3D-ULPIN] Generating deterministic spatial identifiers (SHA-256).`]);

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Ingestion failed on backend');
      }

      // Step 6: Complete
      await new Promise(r => setTimeout(r, 500));
      setCurrentStep(6);
      setIngestLog(prev => [...prev, `[SUCCESS] ${data.message}`]);
      setSuccessResult(data);

      if (data.result?.units && data.result.units.length > 0) {
        onUnitsIngested(data.result.units);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An unexpected error occurred during ingestion.');
      setIngestLog(prev => [...prev, `[ERROR] ${err.message}`]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150 select-none">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-white/20 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-tight font-['Space_Grotesk']">
                  GIS / CAD / Drone Ingestion Pipeline
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  SIH PS 26011 Engine
                </span>
              </div>
              <p className="text-[10px] text-white/50 font-mono">
                Automated 2D-to-3D Extrusion, Volumetric Slicing & 3D-ULPIN Generation
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/60 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Format Selector */}
          <div>
            <label className="text-[11px] font-mono font-bold text-white/60 uppercase block mb-1.5">
              1. Select Input Data Format
            </label>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setSelectedFormat('dxf')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  selectedFormat === 'dxf'
                    ? 'bg-cyan-500/15 border-cyan-400 text-cyan-300 shadow-md shadow-cyan-500/20'
                    : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FileCode className="w-4 h-4 mb-1 text-cyan-400" />
                <div className="text-xs font-bold font-mono">.DXF CAD</div>
                <div className="text-[10px] text-white/40 leading-tight">2D Floor Plan</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('geojson')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  selectedFormat === 'geojson'
                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-300 shadow-md shadow-emerald-500/20'
                    : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Layers className="w-4 h-4 mb-1 text-emerald-400" />
                <div className="text-xs font-bold font-mono">.GeoJSON</div>
                <div className="text-[10px] text-white/40 leading-tight">Cadastral Poly</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('pdf')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  selectedFormat === 'pdf'
                    ? 'bg-amber-500/15 border-amber-400 text-amber-300 shadow-md shadow-amber-500/20'
                    : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4 mb-1 text-amber-400" />
                <div className="text-xs font-bold font-mono">.PDF Plan</div>
                <div className="text-[10px] text-white/40 leading-tight">Vector Prototype</div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('las')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  selectedFormat === 'las'
                    ? 'bg-purple-500/15 border-purple-400 text-purple-300 shadow-md shadow-purple-500/20'
                    : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Box className="w-4 h-4 mb-1 text-purple-400" />
                <div className="text-xs font-bold font-mono">.LAS LiDAR</div>
                <div className="text-[10px] text-white/40 leading-tight">Point Cloud</div>
              </button>
            </div>
          </div>

          {/* Upload Box / Preset Toggle */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold text-white/80">
                2. Input Source File
              </span>
              <span className="text-[10px] font-mono text-cyan-400">
                {selectedFile ? selectedFile.name : `Using bundled SIH 26011 ${selectedFormat.toUpperCase()} sample`}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 p-3 rounded-lg bg-white/5 hover:bg-white/10 border border-dashed border-white/20 text-xs font-mono text-white/70 hover:text-white transition">
                <UploadCloud className="w-4 h-4 text-cyan-400" />
                <span>{selectedFile ? 'Change File' : `Choose .${selectedFormat} file (or use built-in)`}</span>
                <input 
                  type="file" 
                  accept={`.${selectedFormat}`}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setSelectedFile(e.target.files[0]);
                    }
                  }}
                  className="hidden" 
                />
              </label>

              <div className="flex items-center gap-1.5 bg-white/5 px-3 py-2 rounded-lg border border-white/10">
                <span className="text-[10px] font-mono text-white/50">Target Floor:</span>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={customFloor}
                  onChange={(e) => setCustomFloor(parseInt(e.target.value, 10) || 1)}
                  className="w-10 bg-slate-900 text-white font-mono text-xs font-bold px-1.5 py-0.5 rounded border border-white/20 text-center outline-none"
                />
              </div>
            </div>
          </div>

          {/* Progress Tracker */}
          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono font-bold text-white/80">
              <span>3. Live Pipeline Stage Execution</span>
              {isProcessing && (
                <span className="text-cyan-400 flex items-center gap-1 text-[10px] animate-pulse">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Processing...
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              {pipelineSteps.map((step, idx) => {
                const stepNum = idx + 1;
                const isDone = currentStep > stepNum || (currentStep === 6 && stepNum === 6);
                const isCurrent = currentStep === stepNum && isProcessing;

                return (
                  <div 
                    key={idx}
                    className={`flex items-center justify-between p-2 rounded-lg text-xs font-mono transition ${
                      isDone 
                        ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20' 
                        : isCurrent 
                          ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400 animate-pulse' 
                          : 'bg-white/5 text-white/40 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {isDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : isCurrent ? (
                        <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
                      ) : (
                        <div className="w-3.5 h-3.5 rounded-full border border-white/20 flex items-center justify-center text-[9px] shrink-0">
                          {stepNum}
                        </div>
                      )}
                      <div>
                        <span className="font-bold">{step.label}</span>
                        <div className="text-[9px] text-white/40 hidden sm:block">{step.desc}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold">
                      {isDone ? 'COMPLETE' : isCurrent ? 'RUNNING' : 'WAITING'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Execution Log */}
          {ingestLog.length > 0 && (
            <div className="p-3 rounded-lg bg-black/60 border border-white/10 font-mono text-[10px] text-emerald-400 space-y-0.5 max-h-24 overflow-y-auto">
              {ingestLog.map((log, i) => (
                <div key={i} className="leading-tight">{log}</div>
              ))}
            </div>
          )}

          {/* Error Display */}
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/60 text-red-300 text-xs font-mono flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-950 border-t border-white/10 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-mono font-semibold transition"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleRunIngestion}
            disabled={isProcessing}
            className="px-5 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 font-bold text-xs font-mono flex items-center gap-2 shadow-lg shadow-cyan-500/25 transition active:scale-95"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Executing Pipeline...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Process & Ingest 3D Model</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
