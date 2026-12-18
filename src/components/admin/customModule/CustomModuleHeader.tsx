import React from 'react';
import { Code, Plus, RefreshCw } from 'lucide-react';
import type { useCustomModuleManager } from './useCustomModuleManager';

type CustomModuleHeaderProps = Pick<ReturnType<typeof useCustomModuleManager>, 'fetchModules' | 'handleOpenCreate'>;

export const CustomModuleHeader: React.FC<CustomModuleHeaderProps> = ({
  fetchModules,
  handleOpenCreate,
}) => {
  return (
    <>
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Code className="w-6 h-6 text-indigo-600" />
            Schema-Driven JSON Moduly
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Vytvářejte a spravujte vlastní dynamické moduly definované strukturovaným JSON schématem.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchModules()}
            className="px-3.5 py-2 border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Obnovit
          </button>

          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Vytvořit JSON Modul</span>
          </button>
        </div>
      </div>
    </>
  );
};
