import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { Subjekt } from '../../types';

// Zdroj ověření subjektu — stejný blok v detailu registru i mapy,
// aby rodič viděl, odkud údaj pochází a kdy byl ověřen.
export const formatZdrojDatum = (value?: string | Date | null): string | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('cs-CZ');
};

export const SubjektZdrojInfo: React.FC<{ subjekt: Subjekt }> = ({ subjekt }) => {
  const datum = formatZdrojDatum(subjekt.sourceCheckedAt);
  if (!subjekt.sourceUrl && !datum) return null;
  let host = '';
  try {
    host = subjekt.sourceUrl ? new URL(subjekt.sourceUrl).hostname : '';
  } catch {
    host = '';
  }
  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
      <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
      <p className="text-sm text-emerald-900 leading-relaxed">
        Údaje ověřeny z oficiálního zdroje
        {host ? (
          <>
            {' '}
            <a
              href={subjekt.sourceUrl || undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold underline break-all"
            >
              {host}
            </a>
          </>
        ) : null}
        {datum ? <> dne {datum}</> : null}. Pracovníci jsou uvedeni jen tehdy, když je
        úřad sám veřejně zveřejnil.
      </p>
    </div>
  );
};
