import React from 'react';
import { Users, Calendar, MapPin } from 'lucide-react';
import type { CoParentState } from './useCoParent';
import { displayChildName } from '../../../services/coparent/childName';

// Děti a kalendář se zobrazují jen ze skutečných záznamů prostoru
// (dashboard.children / dashboard.events / dashboard.handovers).
export const ChildrenCalendarSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, dashboard, newChild, setNewChild, handleAddChild, newEvent, setNewEvent, handleCreateEvent } = cp;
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

          <form onSubmit={handleAddChild} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Přidat dítě do sdíleného prostoru</h3>
            <p className="text-sm text-slate-600">Záznam uvidí oba rodiče v tomto prostoru.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Jméno</label>
                <input required value={newChild.firstName} onChange={e => setNewChild({ ...newChild, firstName: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Příjmení</label>
                <input required value={newChild.lastName} onChange={e => setNewChild({ ...newChild, lastName: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Datum narození (nepovinné)</label>
                <input type="date" value={newChild.birthDate} onChange={e => setNewChild({ ...newChild, birthDate: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
            </div>
            <div><label className="block text-sm font-bold text-slate-700 mb-1">Poznámka pro oba rodiče (nepovinná)</label>
              <input value={newChild.notes} onChange={e => setNewChild({ ...newChild, notes: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
            <button type="submit" className="min-h-[44px] px-5 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-sm font-bold cursor-pointer">Přidat dítě</button>
          </form>
          {children.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-sm font-bold text-slate-800">Zatím tu není žádné dítě</p>
              <p className="text-xs text-slate-500 mt-1">
                Dítě přidáte formulářem výše nebo importem rozsudku/dohody z přehledu.
                Dokud záznam neexistuje, žádné údaje nezobrazujeme.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {children.map((child: any) => (
                <div key={child.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-base">{displayChildName(child)}</h3>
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

          <form onSubmit={handleCreateEvent} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Přidat událost do sdíleného kalendáře</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Název</label>
                <input required value={newEvent.title} onChange={e => setNewEvent({ ...newEvent, title: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" placeholder="Např. Kontrola u lékaře" /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Datum</label>
                <input type="date" required value={newEvent.date} onChange={e => setNewEvent({ ...newEvent, date: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Čas</label>
                <input type="time" required value={newEvent.time} onChange={e => setNewEvent({ ...newEvent, time: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
              <div><label className="block text-sm font-bold text-slate-700 mb-1">Druh</label>
                <select value={newEvent.category} onChange={e => setNewEvent({ ...newEvent, category: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white">
                  <option value="CARE">Péče</option><option value="SCHOOL">Škola</option>
                  <option value="DOCTOR">Lékař</option><option value="HANDOVER">Předání</option>
                  <option value="OTHER">Jiné</option>
                </select></div>
            </div>
            <div><label className="block text-sm font-bold text-slate-700 mb-1">Popis (nepovinný)</label>
              <input value={newEvent.description} onChange={e => setNewEvent({ ...newEvent, description: e.target.value })} className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white" /></div>
            <button type="submit" className="min-h-[44px] px-5 py-2.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-sm font-bold cursor-pointer">Přidat událost</button>
          </form>
          {events.length === 0 && handovers.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-800">Zatím žádné události ani předání</p>
              <p className="text-xs text-slate-500 mt-1">
                Událost přidáte formulářem výše, předání se zapisují v Deníku předávání. Obojí vidí oba rodiče.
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
