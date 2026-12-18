import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FolderOpen,
} from 'lucide-react';
import { sanitizeCtaUrl } from '../utils';

// ---------------------------------------------------------------------------
// 6. WorkspaceSectionAdapter ("Vaše dokumenty nemusí být rozházené")
// ---------------------------------------------------------------------------
export interface WorkspaceSectionProps {
  title?: string;
  subtitle?: string;
  note?: string;
  ctaText?: string;
  ctaUrl?: string;
  itemsText?: string;
}

export const WorkspaceSectionAdapter: React.FC<WorkspaceSectionProps> = ({
  title = 'Vaše dokumenty nemusí být rozházené',
  subtitle = 'Vytvořte si vlastní opatrovnickou složku',
  note = 'Jednou zadané údaje nemusíte zbytečně přepisovat do dalších částí portálu.',
  ctaText = 'Otevřít Moji pracovnu',
  ctaUrl = '/user-portal',
  itemsText = 'Rozhodnutí soudu\nNávrhy a vyjádření\nKomunikace rodičů\nDůležité události\nDůkazní materiály\nTermíny jednání\nÚdaje o dítěti\nPlán péče\nDůležitá judikatura\nVlastní poznámky',
}) => {
  const safeUrl = sanitizeCtaUrl(ctaUrl);
  const items = itemsText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <section className="py-14 sm:py-20 bg-slate-50 border-b border-slate-200 w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-900 text-xs font-semibold mb-4">
              <FolderOpen className="w-4 h-4" />
              <span>Můj případ & Osobní složka</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
              {title}
            </h2>
            <p className="text-xl font-bold text-blue-900 mb-6">
              {subtitle}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
              {items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2.5 text-sm text-slate-700 bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="font-medium">{item}</span>
                </div>
              ))}
            </div>

            {note && (
              <p className="text-xs text-slate-500 italic mb-6">
                💡 {note}
              </p>
            )}

            <a
              href={safeUrl}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-900 text-white font-bold shadow-md hover:bg-blue-950 transition-all text-sm"
            >
              <span>{ctaText}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-bl-full pointer-events-none"></div>
            <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-900 text-white flex items-center justify-center font-bold">
                📁
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">Klientský spis otce <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700 bg-amber-100 rounded-full px-2 py-0.5 align-middle">Ukázka</span></h3>
                <p className="text-xs text-slate-500">Ilustrační ukázka s vymyšlenými údaji, nejde o skutečný spis.</p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-600">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-bold text-slate-800">Soudní spis:</span> OS Praha 4 • č.j. 12 P 45/2026
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-bold text-slate-800">Harmonogram péče:</span> Liché týdny (ČT - PO), Sudé týdny (ST)
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="font-bold text-slate-800">Důkazní deník:</span> 14 protokolů o předání, 28 BIFF zpráv
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
