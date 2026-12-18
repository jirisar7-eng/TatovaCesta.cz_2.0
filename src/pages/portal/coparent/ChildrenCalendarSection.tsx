import React from 'react';
import { Users, Calendar, MapPin } from 'lucide-react';
import type { CoParentState } from './useCoParent';

// Děti a kalendář se zobrazují jen ze skutečných záznamů prostoru
// (dashboard.children / dashboard.events / dashboard.handovers).
export const ChildrenCalendarSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, dashboard } = cp;
  const children = dashboard?.children || [];
  const events = dashboard?.events || [];
  const handovers = dashboard?.handovers || [];
  return (
    <>
      {activeTab === 'children' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-900" />
            Děti v prostoru
          </h2>
          {children.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-sm font-bold text-slate-800">Zatím tu není žádné dítě</p>
              <p className="text-xs text-slate-500 mt-1">
                Dítě se do prostoru přidá importem rozsudku nebo dohody z přehledu.
                Dokud záznam neexistuje, žádné údaje nezobrazujeme.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {children.map((child: any) => (
                <div key={child.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-base">{child.firstName} {child.lastName}</h3>
                    <span className="px-2.5 py-1 bg-blue-100 text-blue-900 rounded-lg text-xs font-bold">Záznam v prostoru</span>
                  </div>
                  {child.birthDate && <p className="text-xs text-slate-600">Datum narození: {child.birthDate}</p>}
                  {child.notes && <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200 whitespace-pre-wrap">{child.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'calendar' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-900" />
            Kalendář péče a události
          </h2>
          {events.length === 0 && handovers.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-800">Zatím žádné události ani předání</p>
              <p className="text-xs text-slate-500 mt-1">
                Události vznikají importem rozsudku/dohody, předání se zapisují v Deníku předávání.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((ev: any) => (
                <div key={ev.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{ev.title}</div>
                    {ev.description && <p className="text-xs text-slate-600 mt-0.5 whitespace-pre-wrap">{ev.description}</p>}
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(ev.startDate).toLocaleString('cs-CZ')}
                      {ev.endDate ? ` – ${new Date(ev.endDate).toLocaleString('cs-CZ')}` : ''}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 bg-blue-100 text-blue-900 rounded-lg text-xs font-bold shrink-0">{ev.category}</span>
                </div>
              ))}
              {handovers.map((h: any) => (
                <div key={h.id} className="p-4 rounded-2xl border border-slate-200 bg-white flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">Předání</div>
                    <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {h.location || 'Místo není uvedené'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{new Date(h.scheduledAt).toLocaleString('cs-CZ')}</p>
                    {h.notes && <p className="text-xs text-slate-600 mt-1 whitespace-pre-wrap">{h.notes}</p>}
                  </div>
                  <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold shrink-0">{h.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};
