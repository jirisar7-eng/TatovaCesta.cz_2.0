import React from 'react';
import { X } from 'lucide-react';
import { SchemaDrivenRenderer } from '../../common/SchemaDrivenRenderer';
import type { useCustomModuleManager } from './useCustomModuleManager';

type CustomModulePreviewModalProps = Pick<ReturnType<typeof useCustomModuleManager>, 'previewModalModule' | 'setPreviewModalModule'>;

export const CustomModulePreviewModal: React.FC<CustomModulePreviewModalProps> = ({
  previewModalModule,
  setPreviewModalModule,
}) => {
  return (
    <>
      {/* Standalone Preview Modal */}
      {previewModalModule && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                  Živý náhled modulu
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  {previewModalModule.title}
                </h3>
              </div>
              <button
                onClick={() => setPreviewModalModule(null)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <SchemaDrivenRenderer
              contentJson={previewModalModule.contentJson}
              title={previewModalModule.title}
              category={previewModalModule.category}
            />

            <div className="flex justify-end pt-4 border-t border-slate-200">
              <button
                onClick={() => setPreviewModalModule(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                Zavřít náhled
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
