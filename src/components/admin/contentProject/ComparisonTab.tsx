import React from 'react';
import { CheckCircle2, Lightbulb } from 'lucide-react';
import type { ContentProjectState } from './useContentProjectCenter';

type Props = Pick<ContentProjectState, 'activeSubTab'>;

export const ComparisonTab: React.FC<Props> = ({ activeSubTab }) => {
  return (
    <>
      {/* SUB-TAB 3: CO MAME VS CO CHYBI */}
      {activeSubTab === 'comparison' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Srovnávací matice: Co máme vs. Co doporučují audity doplnit
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Detailní auditní rozbor stavu komponent a plánovaných rozšíření pro další produkční cykly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Column 1: CO MÁME HOTOVO */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-extrabold text-emerald-900">
                  CO PORTÁL JIŽ PLNĚ OBSAHUJE (100% PRODUKCE)
                </h3>
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200 text-xs space-y-1.5">
                  <div className="font-bold text-emerald-950">✅ Oficiální kalkulačka výživného (MS ČR 2023)</div>
                  <p className="text-emerald-800 leading-relaxed">
                    Kompletní výpočet dle 4 věkových kategorií, záchranná kontrolní částka a PDF export.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200 text-xs space-y-1.5">
                  <div className="font-bold text-emerald-950">✅ Rejstřík 206 pracovišť OSPOD a 86 soudů ČR</div>
                  <p className="text-emerald-800 leading-relaxed">
                    Plná interaktivní mapa Leaflet, GPS souřadnice, úřední hodiny, kontakty a hodnocení.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200 text-xs space-y-1.5">
                  <div className="font-bold text-emerald-950">✅ Centrální judikatura ÚS & NS</div>
                  <p className="text-emerald-800 leading-relaxed">
                    Strukturovaná databáze klíčových nálezů k péči o děti, výživnému a procesním právům.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200 text-xs space-y-1.5">
                  <div className="font-bold text-emerald-950">✅ Klientská zóna & Opatrovnická složka</div>
                  <p className="text-emerald-800 leading-relaxed">
                    Evidence případu, dětí, rozsudků, finančních závazků, deník předávání a 2FA zabezpečení.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200 text-xs space-y-1.5">
                  <div className="font-bold text-emerald-950">✅ Hierarchická administrace (8 oblastí)</div>
                  <p className="text-emerald-800 leading-relaxed">
                    Puck CMS, e-Sbírka konektor, Uživatelé & RBAC, Mailcow správa a Audit Center.
                  </p>
                </div>
              </div>
            </div>

            {/* Column 2: CO DOPORUČUJÍ AUDITY DOPLNIT */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-blue-200">
                <Lightbulb className="w-5 h-5 text-blue-900" />
                <h3 className="text-sm font-extrabold text-blue-900">
                  CO DOPORUČUJÍ AUDITY DOPLNIT (ROADMAPA & BACKLOG)
                </h3>
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-200 text-xs space-y-1.5">
                  <div className="font-bold text-blue-950">💡 Mobilní PWA offline režim (IndexedDB)</div>
                  <p className="text-blue-800 leading-relaxed">
                    Možnost přistupovat ke krizovým kontaktům a soudním dokumentům bez připojení k internetu.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-200 text-xs space-y-1.5">
                  <div className="font-bold text-blue-950">💡 Automatické notifikace před předáním dětí</div>
                  <p className="text-blue-800 leading-relaxed">
                    Push / SMS / e-mailové připomínky 24 hodin před předáním dětí dle harmonogramu.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-200 text-xs space-y-1.5">
                  <div className="font-bold text-blue-950">💡 Průvodce mezinárodními únosy dětí (ÚMPOD)</div>
                  <p className="text-blue-800 leading-relaxed">
                    Návody a vzory pro přeshraniční spory a aplikaci Haagské úmluvy.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-200 text-xs space-y-1.5">
                  <div className="font-bold text-blue-950">💡 AI tónový analyzátor pro Co-Parenting zprávy</div>
                  <p className="text-blue-800 leading-relaxed">
                    Upozornění rodiče na agresivní formulace před odesláním zprávy do auditované knihy.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-blue-50/40 border border-blue-200 text-xs space-y-1.5">
                  <div className="font-bold text-blue-950">💡 Automatický import judikátů přes RSS ÚS ČR</div>
                  <p className="text-blue-800 leading-relaxed">
                    Pravidelná kontrola nových nálezů Ústavního soudu a návrh na zařazení do judikatury.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
