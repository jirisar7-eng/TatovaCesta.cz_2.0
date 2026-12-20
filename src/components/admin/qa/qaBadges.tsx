import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export const getSeverityBadge = (severity: string) => {
  switch (severity) {
    case 'P0':
    case 'CRITICAL':
      return <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-black uppercase">P0 (Kritický)</span>;
    case 'P1':
    case 'HIGH':
      return <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200 text-[10px] font-black uppercase">P1 (Vysoký)</span>;
    case 'P2':
    case 'MEDIUM':
      return <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-black uppercase">P2 (Střední)</span>;
    case 'P3':
    case 'LOW':
      return <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-black uppercase">P3 (Nízký)</span>;
    default:
      return <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200 text-[10px] font-bold uppercase">{severity}</span>;
  }
};

export const getVerdictBadge = (verdict?: string) => {
  if (verdict === 'PRODUCTION READY') {
    return (
      <div className="px-4 py-2 rounded-2xl bg-emerald-500/10 text-emerald-700 border border-emerald-500/30 flex items-center gap-2 font-black text-xs uppercase tracking-wider">
        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
        PRODUCTION READY
      </div>
    );
  }
  if (verdict === 'PRODUCTION READY WITH WARNINGS') {
    return (
      <div className="px-4 py-2 rounded-2xl bg-amber-500/10 text-amber-800 border border-amber-500/30 flex items-center gap-2 font-black text-xs uppercase tracking-wider">
        <AlertTriangle className="w-5 h-5 text-amber-600" />
        PRODUCTION READY WITH WARNINGS
      </div>
    );
  }
  if (verdict === 'NOT PRODUCTION READY') {
    return (
      <div className="px-4 py-2 rounded-2xl bg-rose-500/10 text-rose-800 border border-rose-500/30 flex items-center gap-2 font-black text-xs uppercase tracking-wider">
        <XCircle className="w-5 h-5 text-rose-600" />
        NOT PRODUCTION READY
      </div>
    );
  }
  return (
    <div className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-700 border border-slate-300 flex items-center gap-2 font-black text-xs uppercase tracking-wider">
      <AlertTriangle className="w-5 h-5 text-slate-500" />
      VERDIKT NEUVEDEN
    </div>
  );
};

