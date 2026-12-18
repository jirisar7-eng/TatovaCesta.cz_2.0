import { Calendar, CheckCircle2, Clock } from 'lucide-react';

export const formatDate = (dateInput: string | Date | null | undefined): string => {
  if (!dateInput) return 'Není specifikováno';
  const date = new Date(dateInput);
  return date.toLocaleDateString('cs-CZ', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

export const formatDateTime = (dateInput: string | Date | null | undefined): string => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  return date.toLocaleString('cs-CZ', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// Helper to render validity badge
export const renderValidityBadge = (status: string | undefined) => {
  if (status === 'CURRENT' || status === 'ACTIVE' || status === 'PLATNY') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" />
        <span>Platné a účinné znění (CURRENT)</span>
      </span>
    );
  }
  if (status === 'PAST') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
        <Clock className="w-3 h-3" />
        <span>Historické znění (PAST)</span>
      </span>
    );
  }
  if (status === 'FUTURE') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
        <Calendar className="w-3 h-3" />
        <span>Budoucí schválené znění (FUTURE)</span>
      </span>
    );
  }
  return (
    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
      {status || 'NEZNÁMÝ'}
    </span>
  );
};
