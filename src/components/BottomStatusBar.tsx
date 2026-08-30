import React from 'react';
import { 
  Database, 
  Globe, 
  Cpu, 
  Radio, 
  MapPin, 
  ShieldCheck, 
  Terminal 
} from 'lucide-react';

interface BottomStatusBarProps {
  activeVoxelsCount: number;
}

export const BottomStatusBar: React.FC<BottomStatusBarProps> = ({
  activeVoxelsCount,
}) => {
  return (
    <footer className="h-10 glass-panel px-6 flex items-center justify-between text-[10px] text-white/40 uppercase font-bold tracking-widest select-none overflow-x-auto shadow-md border-t border-white/10">
      {/* Left: Spatial Coordinate System & Datum */}
      <div className="flex items-center gap-6 shrink-0">
        <div className="flex items-center gap-1.5 text-white/60">
          <Globe className="w-3.5 h-3.5 text-cyan-400" />
          <span>CRS: <strong className="text-white font-mono">EPSG:32643 (UTM 43N)</strong></span>
        </div>

        <span className="text-white/10 hidden sm:inline">•</span>

        <div className="hidden sm:flex items-center gap-1.5 text-white/60">
          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
          <span>Datum: <strong className="text-white font-mono">WGS84 + EGM2008</strong></span>
        </div>

        <span className="text-white/10 hidden md:inline">•</span>

        <div className="hidden md:flex items-center gap-1.5 text-white/60">
          <Database className="w-3.5 h-3.5 text-amber-400" />
          <span>Engine: <strong className="text-white font-mono">PostGIS 3.4.1 3D</strong></span>
        </div>

        <span className="text-white/10 hidden lg:inline">•</span>

        <div className="hidden lg:flex items-center gap-1.5 text-white/60">
          <Radio className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
          <span>Cesium Ion: <strong className="text-cyan-300 font-mono">Asset #2 (Streaming)</strong></span>
        </div>
      </div>

      {/* Right: Engine Status, Latency, Telemetry */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="flex items-center gap-1.5 text-white/70">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
          <span>Spatial Server Online</span>
        </div>

        <span className="text-white/10 hidden sm:inline">•</span>

        <div className="font-mono text-cyan-400 font-normal lowercase text-[11px] flex items-center gap-1">
          <span>latency:</span>
          <span className="font-bold">0.04s</span>
        </div>
      </div>
    </footer>
  );
};

