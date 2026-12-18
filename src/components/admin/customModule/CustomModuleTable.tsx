import React from 'react';
import { Box, CheckCircle2, Code, Edit, Eye, RefreshCw, Trash2, XCircle } from 'lucide-react';
import type { useCustomModuleManager } from './useCustomModuleManager';

type CustomModuleTableProps = Pick<ReturnType<typeof useCustomModuleManager>, 'loading' | 'filteredModules' | 'handleToggleState' | 'setPreviewModalModule' | 'handleOpenEdit' | 'handleDelete'>;

export const CustomModuleTable: React.FC<CustomModuleTableProps> = ({
  loading,
  filteredModules,
  handleToggleState,
  setPreviewModalModule,
  handleOpenEdit,
  handleDelete,
}) => {
  return (
    <>
      {/* Modules Table List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
            <span>Načítám Schema-Driven moduly...</span>
          </div>
        ) : filteredModules.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs space-y-2">
            <Box className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-700">Žádné Schema-Driven moduly nebyl nalezeny.</p>
            <p className="text-[11px] opacity-80">
              Vytvořte svůj první modul tlačítkem "Vytvořit JSON Modul" výše.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-extrabold text-[10px] tracking-wider">
                  <th className="py-3 px-4">Modul / Název</th>
                  <th className="py-3 px-4">Slug / Cesta</th>
                  <th className="py-3 px-4">Kategorie</th>
                  <th className="py-3 px-4 text-center">Aktivní</th>
                  <th className="py-3 px-4 text-center">V Menu</th>
                  <th className="py-3 px-4 text-right">Akce</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredModules.map((mod) => (
                  <tr key={mod.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center">
                          <Code className="w-4 h-4" />
                        </div>
                        <span>{mod.title}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-600 text-[11px]">
                      /{mod.slug}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">
                        {mod.category}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleToggleState(mod.id, 'isActive', mod.isActive)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold cursor-pointer transition-all ${
                          mod.isActive
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {mod.isActive ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Aktivní</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3 text-slate-400" />
                            <span>Vypnutý</span>
                          </>
                        )}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleToggleState(mod.id, 'showInMenu', mod.showInMenu)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold cursor-pointer transition-all ${
                          mod.showInMenu
                            ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {mod.showInMenu ? 'Ano' : 'Ne'}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setPreviewModalModule(mod)}
                          title="Živý náhled"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleOpenEdit(mod)}
                          title="Upravit modul"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-700 cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleDelete(mod.id, mod.title)}
                          title="Smazat modul"
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};
