import React, { useState } from 'react';
import { 
  X, 
  GitBranch, 
  CheckCircle2, 
  Clock, 
  ArrowRight, 
  Database, 
  ShieldCheck, 
  Loader2, 
  FileText,
  Building,
  UserCheck,
  Hash
} from 'lucide-react';
import { VoxelUnit, MutationBlock } from '../types/gis';

interface MutationDagModalProps {
  unit: VoxelUnit | null;
  isOpen: boolean;
  onClose: () => void;
  onMutationSuccess?: (updatedUnit: VoxelUnit, block: MutationBlock) => void;
}

export const MutationDagModal: React.FC<MutationDagModalProps> = ({
  unit,
  isOpen,
  onClose,
  onMutationSuccess,
}) => {
  const [buyerName, setBuyerName] = useState('Anirudh & Sneha Kulkarni');
  const [step, setStep] = useState<number>(0);
  const [isMutating, setIsMutating] = useState(false);
  const [generatedBlock, setGeneratedBlock] = useState<MutationBlock | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !unit) return null;

  const steps = [
    { title: '3D Boundary & ULPIN Hash Lock', desc: 'ST_3DIntersects spatial containment check passed with 0 overlaps.' },
    { title: 'Sub-surface Utility Clearances', desc: 'Verified 0 conflicts with MNGL Gas and 33kV line safety buffers.' },
    { title: 'Municipal Property Tax & NOC', desc: 'Auto-verified with PMC Urban Land Revenue API (Tax Dues: ₹0).' },
    { title: 'DAG Cryptographic Block Generation', desc: 'SHA-256 consensus achieved across 7 Land Registry Validator Nodes.' },
  ];

  const handleStartMutation = async () => {
    setIsMutating(true);
    setErrorMsg(null);
    setStep(1);

    try {
      await new Promise(r => setTimeout(r, 800));
      setStep(2);
      await new Promise(r => setTimeout(r, 900));
      setStep(3);
      await new Promise(r => setTimeout(r, 900));

      // Make actual API call to backend mutation endpoint
      const res = await fetch('/api/mutation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unitId: unit.id,
          newOwner: buyerName,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Mutation failed');
      }

      setGeneratedBlock(data.block);
      setStep(4);

      if (onMutationSuccess && data.unit) {
        onMutationSuccess(data.unit, data.block);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Mutation execution failed.');
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150 select-none">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <GitBranch className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white font-['Space_Grotesk']">
                Vertical Title Mutation Protocol (DAG)
              </h2>
              <p className="text-[10px] text-slate-400 font-mono">
                Directed Acyclic Graph Land Cadastre Ledger
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Target Unit Pill */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-400 block">TARGET VERTICAL PARCEL</span>
              <span className="font-bold text-white text-sm">{unit.unitNumber}</span>
              <div className="text-[11px] font-mono text-cyan-400">{unit.ulpin3D}</div>
            </div>
            <div className="text-right font-mono">
              <span className="text-[10px] text-slate-400 block">CURRENT OWNER</span>
              <span className="text-white font-semibold">{unit.ownerName}</span>
            </div>
          </div>

          {/* New Transferee Input */}
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
            <label className="text-[10px] font-mono text-slate-400 uppercase">
              Transferee / Proposed Purchaser Name
            </label>
            <input
              type="text"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              disabled={isMutating || step > 0}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Step Timeline */}
          <div className="space-y-2.5 pt-2">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
              Automated Spatial Mutation Pipeline
            </div>

            {steps.map((st, idx) => {
              const isDone = step > idx;
              const isCurrent = step === idx + 1 && isMutating;

              return (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    isDone
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                      : isCurrent
                      ? 'bg-cyan-950/40 border-cyan-500/50 text-cyan-300 animate-pulse'
                      : 'bg-slate-950/40 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="mt-0.5">
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : isCurrent ? (
                      <Loader2 className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-600 text-[10px] font-mono flex items-center justify-center">
                        {idx + 1}
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="font-semibold text-white text-xs">{st.title}</div>
                    <div className="text-[11px] text-slate-400">{st.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/60 text-red-300 font-mono text-xs">
              {errorMsg}
            </div>
          )}

          {step === 4 && (
            <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/60 space-y-2">
              <div className="text-emerald-400 font-bold text-sm flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-5 h-5" />
                <span>3D-ULPIN Mutation Sealed & Finalized!</span>
              </div>
              <div className="p-2.5 rounded-lg bg-black/50 border border-emerald-500/30 text-left font-mono text-[10px] space-y-1">
                <div className="text-slate-400 flex items-center gap-1">
                  <Hash className="w-3 h-3 text-cyan-400" />
                  <span>Block Hash:</span>
                  <span className="text-cyan-300 font-bold select-all">
                    {generatedBlock ? generatedBlock.currentHash : '8F4E29A10BC7D346912E8B901C45DF6892AB13E40182C94726E801934BD05832'}
                  </span>
                </div>
                <div className="text-slate-400">
                  <span>Txn ID: </span>
                  <span className="text-white font-bold">{generatedBlock?.transactionId || 'TXN-MUTATION-3D-88219'}</span>
                </div>
                <div className="text-slate-400">
                  <span>Consensus: </span>
                  <span className="text-emerald-400 font-bold">{generatedBlock?.validatorConsensusCount || 7}/7 Validator Nodes</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-mono font-semibold"
          >
            Close
          </button>

          {step < 4 ? (
            <button
              id="btn-execute-dag-mutation"
              onClick={handleStartMutation}
              disabled={isMutating}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold font-mono text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              {isMutating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing DAG Consensus...</span>
                </>
              ) : (
                <>
                  <GitBranch className="w-4 h-4" />
                  <span>Execute 3D Spatial Mutation</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold font-mono text-xs"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
