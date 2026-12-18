import React from 'react';
import { Users, Calendar } from 'lucide-react';
import type { CoParentState } from './useCoParent';

export const ChildrenCalendarSection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, space } = cp;
  return (
    <>
      {/* TAB 2: CHILDREN */}
      {activeTab === 'children' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-900" />
            Děti ve spisu
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {space?.children?.map((child: any) => (
              <div key={child.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-base">{child.firstName} {child.lastName}</h3>
                  <span className="px-2.5 py-1 bg-blue-100 text-blue-900 rounded-lg text-xs font-bold">Aktivní profil</span>
                </div>
                {child.birthDate && <p className="text-xs text-slate-600">Datum narození: {child.birthDate}</p>}
                {child.notes && <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">{child.notes}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CALENDAR */}
      {activeTab === 'calendar' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-900" />
              Kalendář péče & události
            </h2>
            <button className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-bold cursor-pointer">
              + Přidat událost
            </button>
          </div>
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
            <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-800">Kalendář střídavé péče a termínů</p>
            <p className="text-xs text-slate-500 mt-1">Zde se přehledně zobrazují dny u otce, u matky, kroužky a lékařské termíny.</p>
          </div>
        </div>
      )}
    </>
  );
};
