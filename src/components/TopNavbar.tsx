import React, { useState, useRef, useEffect } from 'react';
import { 
  Search, 
  Bell, 
  UserCheck, 
  ChevronDown, 
  Box, 
  Shield, 
  Layers, 
  AlertTriangle, 
  Building2, 
  FileCheck, 
  ExternalLink,
  MapPin,
  CheckCircle2,
  X
} from 'lucide-react';
import { RoleType, SearchResultItem, VoxelUnit } from '../types/gis';
import { INITIAL_SEARCH_SUGGESTIONS, MOCK_VOXEL_UNITS } from '../data/mockGisData';

interface TopNavbarProps {
  currentRole: RoleType;
  onRoleChange: (role: RoleType) => void;
  onSelectUnit: (unit: VoxelUnit | null) => void;
  onOpenEncroachmentModal: () => void;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  currentRole,
  onRoleChange,
  onSelectUnit,
  onOpenEncroachmentModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(2);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
      if (roleRef.current && !roleRef.current.contains(e.target as Node)) {
        setIsRoleDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter search suggestions
  const filteredSuggestions = searchQuery.trim() === ''
    ? INITIAL_SEARCH_SUGGESTIONS
    : INITIAL_SEARCH_SUGGESTIONS.filter(
        (item) =>
          item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.badge.toLowerCase().includes(searchQuery.toLowerCase())
      );

  const handleSelectSearchItem = (item: SearchResultItem) => {
    if (item.unitId) {
      const unit = MOCK_VOXEL_UNITS.find((u) => u.id === item.unitId);
      if (unit) {
        onSelectUnit(unit);
      }
    }
    setSearchQuery(item.title);
    setIsSearchFocused(false);
  };

  return (
    <header className="relative z-30 h-16 glass-panel px-6 flex items-center justify-between gap-4 select-none border-b border-white/10 shadow-lg">
      {/* Left: Brand & Ministry of Rural Development Badge */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center border border-cyan-500/50 relative overflow-hidden shadow-[0_0_15px_rgba(0,240,255,0.2)]">
            <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/40 to-transparent"></div>
            <div className="w-5 h-5 border-2 border-white rotate-45 flex items-center justify-center">
              <div className="w-2 h-2 bg-cyan-400"></div>
            </div>
          </div>

          <div>
            <h1 className="font-bold text-lg leading-tight tracking-tight text-white font-['Space_Grotesk']">
              GeoVoxel-<span className="text-cyan-400">3D</span>
            </h1>
            <p className="text-[9px] uppercase tracking-widest text-white/40 font-mono">
              Ministry of Rural Development
            </p>
          </div>
        </div>

        <div className="hidden xl:flex items-center gap-2 pl-3 border-l border-white/10">
          <div className="px-2 py-1 rounded bg-white/5 border border-white/10 flex items-center gap-1.5 text-[11px] text-slate-300">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-medium text-slate-200">Unified 3D-ULPIN Cadastre</span>
            <span className="text-white/20">•</span>
            <span className="text-amber-400 font-mono text-[10px]">SIH Digital Twin</span>
          </div>
        </div>
      </div>

      {/* Center: Global Search Bar with Autocomplete */}
      <div ref={searchRef} className="relative flex-1 max-w-xl mx-4 sm:mx-8">
        <div className="relative w-full">
          <input
            id="global-3d-ulpin-search-input"
            type="text"
            placeholder="Search 3D-ULPIN (e.g. 28-502-14029384721-A-F04-U102), Plot #..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            className="w-full bg-white/5 border border-white/10 rounded-full py-2 pl-10 pr-10 text-xs sm:text-sm text-cyan-200 placeholder-white/30 focus:outline-none focus:border-cyan-500/50 focus:bg-white/10 font-mono transition-all"
          />
          <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-white/30 pointer-events-none" />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-2.5 text-white/40 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Autocomplete Dropdown Panel */}
        {isSearchFocused && (
          <div className="absolute top-full left-0 right-0 mt-1.5 glass-panel bg-slate-950/95 backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="p-2 border-b border-white/10 text-[10px] font-mono text-white/40 uppercase tracking-wider flex items-center justify-between">
              <span>Verified Spatial Records</span>
              <span>{filteredSuggestions.length} Results</span>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
              {filteredSuggestions.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectSearchItem(item)}
                  className="w-full p-2.5 text-left hover:bg-white/5 flex items-start justify-between gap-3 transition-colors group"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-cyan-400 group-hover:border-cyan-500/50">
                      {item.type === 'ulpin' && <Box className="w-3.5 h-3.5" />}
                      {item.type === 'plot' && <Building2 className="w-3.5 h-3.5" />}
                      {item.type === 'coordinate' && <MapPin className="w-3.5 h-3.5 text-emerald-400" />}
                      {item.type === 'owner' && <UserCheck className="w-3.5 h-3.5 text-purple-400" />}
                    </div>
                    <div>
                      <div className="text-xs font-mono font-semibold text-white group-hover:text-cyan-300">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-white/50 line-clamp-1">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border shrink-0 ${
                      item.badge.includes('ENCROACHMENT')
                        ? 'bg-red-500/20 text-red-300 border-red-500/40 animate-pulse'
                        : item.badge.includes('MUTATION')
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    {item.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: Role Switcher, Notification Center, User Profile */}
      <div className="flex items-center gap-4 shrink-0">
        {/* Role Switcher Dropdown */}
        <div ref={roleRef} className="relative flex items-center gap-2">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-[10px] text-white/40 uppercase font-semibold">Role</span>
            <span className="text-xs font-medium text-white">
              {currentRole === 'surveyor'
                ? 'Surveyor Mode'
                : currentRole === 'assessor'
                ? 'Municipal Assessor'
                : 'Citizen Portal'}
            </span>
          </div>

          <button
            id="role-switcher-button"
            onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
            className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-xs font-bold hover:scale-105 transition"
            title="Switch Persona"
          >
            {currentRole === 'surveyor' ? 'SR' : currentRole === 'assessor' ? 'MA' : 'CP'}
          </button>

          {isRoleDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 glass-panel bg-slate-950/95 backdrop-blur-xl border border-white/10 shadow-2xl p-1.5 z-50">
              <div className="px-2 py-1 text-[10px] font-mono text-white/40 uppercase">
                Switch Operating Persona
              </div>
              <button
                id="role-option-surveyor"
                onClick={() => {
                  onRoleChange('surveyor');
                  setIsRoleDropdownOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between ${
                  currentRole === 'surveyor'
                    ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <span>Surveyor Mode</span>
                <span className="text-[10px] text-cyan-400 font-mono">BIM / LiDAR</span>
              </button>
              <button
                id="role-option-assessor"
                onClick={() => {
                  onRoleChange('assessor');
                  setIsRoleDropdownOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between ${
                  currentRole === 'assessor'
                    ? 'bg-amber-500/20 text-amber-300 font-semibold'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <span>Municipal Assessor</span>
                <span className="text-[10px] text-amber-400 font-mono">Tax / RERA</span>
              </button>
              <button
                id="role-option-citizen"
                onClick={() => {
                  onRoleChange('citizen');
                  setIsRoleDropdownOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between ${
                  currentRole === 'citizen'
                    ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                    : 'text-slate-300 hover:bg-white/5'
                }`}
              >
                <span>Citizen Portal</span>
                <span className="text-[10px] text-emerald-400 font-mono">Deed / UDS</span>
              </button>
            </div>
          )}
        </div>

        {/* Notification Bell with Active Encroachment Alerts */}
        <div ref={notifRef} className="relative">
          <button
            id="notifications-bell-btn"
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            className="relative p-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white/80 hover:text-white transition"
          >
            <Bell className="w-4 h-4" />
            {unreadAlertsCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] font-bold font-mono animate-bounce">
                {unreadAlertsCount}
              </span>
            )}
          </button>

          {isNotificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 glass-panel bg-slate-950/95 backdrop-blur-xl border border-white/10 shadow-2xl p-3 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-white/10">
                <div className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Spatial Cadastre Alerts
                  </span>
                </div>
                <span className="text-[10px] font-mono text-red-400 font-bold bg-red-500/10 px-2 py-0.5 rounded border border-red-500/30">
                  2 CRITICAL
                </span>
              </div>

              <div className="mt-2 space-y-2 max-h-80 overflow-y-auto">
                <div
                  onClick={() => {
                    onOpenEncroachmentModal();
                    setIsNotificationsOpen(false);
                  }}
                  className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 hover:bg-red-900/40 cursor-pointer transition"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-red-300 mb-1">
                    <span>Volumetric Conflict: Flat 402</span>
                    <span className="text-[10px] font-mono text-slate-400">14m ago</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    ST_3DIntersects detected 1.4m cantilever encroachment into Common Elevator Core (CPU-CORE-02).
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-red-400 font-bold">
                    <span>3D-ULPIN: ...-F04-U102</span>
                    <span className="underline">View 3D Conflict →</span>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-500/30 hover:bg-amber-900/30 cursor-pointer transition">
                  <div className="flex items-center justify-between text-xs font-semibold text-amber-300 mb-1">
                    <span>3D Utility Buffer Breach Alert</span>
                    <span className="text-[10px] font-mono text-slate-400">1h ago</span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    High-pressure Gas Feeder (MNGL 5.5 bar) is within 0.8m of Basement -2 foundation piling.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
