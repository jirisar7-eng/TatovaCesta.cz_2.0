import React from 'react';
import {
  Users,
  Plus,
  Phone,
  Mail,
} from 'lucide-react';
import type { MapaState } from './useMapaSubjektu';
import { formatZdrojDatum } from '../SubjektZdrojInfo';

export const MapaDetailWorkers: React.FC<{ mapa: MapaState }> = ({ mapa }) => {
  const {
    onNavigate,
    currentUser,
    detailSubjekt,
    setShowAddPracovnikModal,
  } = mapa;
  return (
    <>
            {/* Workers / Contact Persons Section */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span>Konkrétní pracovníci / Kontakty ({detailSubjekt.pracovnici?.length || 0})</span>
                </h3>
                <button
                  onClick={() => {
                    if (!currentUser) {
                      if (confirm('Pro přidání nebo navržení pracovníka se musíte přihlásit. Chcete přejít na přihlášení?')) {
                        if (onNavigate) onNavigate('/login');
                        else window.location.href = '/login';
                      }
                      return;
                    }
                    setShowAddPracovnikModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-1.5 rounded-xl text-sm transition-all cursor-pointer border border-indigo-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Navrhnout pracovníka</span>
                </button>
              </div>

              {!detailSubjekt.pracovnici || detailSubjekt.pracovnici.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-center text-sm text-slate-500 italic">
                  Zatím zde nejsou evidováni žádní konkrétní pracovníci.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {detailSubjekt.pracovnici.map((prac) => (
                    <div
                      key={prac.id}
                      className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between space-y-2"
                    >
                      <div>
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="font-bold text-slate-900 text-sm sm:text-sm">{prac.jmeno}</h4>
                            {prac.pozice && (
                              <p className="text-sm text-indigo-600 font-semibold">{prac.pozice}</p>
                            )}
                            {(prac.sourceUrl || prac.sourceCheckedAt) && (
                              <p className="text-sm text-slate-500">
                                Zdroj: úřad{formatZdrojDatum(prac.sourceCheckedAt) ? `, ověřeno ${formatZdrojDatum(prac.sourceCheckedAt)}` : ''}
                              </p>
                            )}
                          </div>
                          {prac.kancelar && (
                            <span className="bg-slate-200 text-slate-700 text-sm font-bold px-2 py-0.5 rounded-md">
                              {prac.kancelar}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1 text-sm text-slate-600 pt-2 border-t border-slate-200/60">
                        {prac.telefon && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{prac.telefon}</span>
                          </div>
                        )}
                        {prac.email && (
                          <div className="flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{prac.email}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
    </>
  );
};
