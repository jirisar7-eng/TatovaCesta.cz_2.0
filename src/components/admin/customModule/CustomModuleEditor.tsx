import React from 'react';
import { AlertTriangle, Eye, FileCode, Save, Sparkles, X } from 'lucide-react';
import { SchemaDrivenRenderer } from '../../common/SchemaDrivenRenderer';
import { JSON_PRESETS } from './presets';
import type { useCustomModuleManager } from './useCustomModuleManager';

type CustomModuleEditorProps = Pick<ReturnType<typeof useCustomModuleManager>, 'isEditing' | 'editingId' | 'setIsEditing' | 'title' | 'handleTitleChange' | 'slug' | 'setSlug' | 'category' | 'setCategory' | 'icon' | 'setIcon' | 'isActive' | 'setIsActive' | 'showInMenu' | 'setShowInMenu' | 'handleApplyPreset' | 'handleFormatJson' | 'editorTab' | 'setEditorTab' | 'validateJson' | 'jsonError' | 'contentJson' | 'setContentJson' | 'setJsonError' | 'saving' | 'handleSave'>;

export const CustomModuleEditor: React.FC<CustomModuleEditorProps> = ({
  isEditing,
  editingId,
  setIsEditing,
  title,
  handleTitleChange,
  slug,
  setSlug,
  category,
  setCategory,
  icon,
  setIcon,
  isActive,
  setIsActive,
  showInMenu,
  setShowInMenu,
  handleApplyPreset,
  handleFormatJson,
  editorTab,
  setEditorTab,
  validateJson,
  jsonError,
  contentJson,
  setContentJson,
  setJsonError,
  saving,
  handleSave,
}) => {
  return (
    <>
      {/* Editor Modal / Workspace */}
      {isEditing && (
        <div className="p-6 rounded-2xl bg-white border border-indigo-200 shadow-xl space-y-5 relative">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <h3 className="font-bold text-slate-900 text-base">
                {editingId ? 'Úprava Schema-Driven modulu' : 'Nový Schema-Driven modul'}
              </h3>
            </div>
            <button
              onClick={() => setIsEditing(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Název modulu *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Např. Krizový rozcestník"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">URL Slug *</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="krizovy-rozcestnik-modul"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kategorie</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Krizová pomoc & Komunita"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Ikona (Lucide)</label>
              <input
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="ShieldAlert, FileText, Box..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>
          </div>

          {/* Checkboxes */}
          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>Aktivní modul (dostupný pro uživatele)</span>
            </label>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showInMenu}
                onChange={(e) => setShowInMenu(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>Zobrazit v menu hlavního portálu</span>
            </label>
          </div>

          {/* Presets and JSON Editor bar */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <FileCode className="w-4 h-4 text-slate-600" />
                <span className="text-xs font-bold text-slate-800">
                  Definice obsahu (JSON Schema):
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Presets Dropdown */}
                <select
                  onChange={(e) => {
                    const idx = parseInt(e.target.value, 10);
                    if (!isNaN(idx) && JSON_PRESETS[idx]) {
                      handleApplyPreset(JSON_PRESETS[idx].json);
                      setCategory(JSON_PRESETS[idx].category);
                      setIcon(JSON_PRESETS[idx].icon);
                    }
                  }}
                  defaultValue=""
                  className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-slate-300 rounded-lg text-slate-700"
                >
                  <option value="" disabled>
                    -- Načíst vzorovou šablonu --
                  </option>
                  {JSON_PRESETS.map((p, idx) => (
                    <option key={idx} value={idx}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleFormatJson}
                  className="px-2.5 py-1 text-[11px] font-bold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  Formátovat JSON
                </button>

                {/* Tab Switcher: Editor vs Live Preview */}
                <div className="flex items-center bg-slate-200 p-0.5 rounded-lg text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setEditorTab('editor')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      editorTab === 'editor'
                        ? 'bg-white text-indigo-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Kód (JSON)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      validateJson();
                      setEditorTab('preview');
                    }}
                    className={`px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${
                      editorTab === 'preview'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    Živý náhled
                  </button>
                </div>
              </div>
            </div>

            {/* Error Message if JSON Invalid */}
            {jsonError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-mono text-[11px]">{jsonError}</span>
              </div>
            )}

            {/* Editor vs Live Preview Display */}
            {editorTab === 'editor' ? (
              <textarea
                value={contentJson}
                onChange={(e) => {
                  setContentJson(e.target.value);
                  setJsonError(null);
                }}
                rows={14}
                className="w-full p-4 font-mono text-xs bg-slate-950 text-emerald-400 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner leading-relaxed"
                placeholder='{\n  "version": "1.0",\n  "sections": []\n}'
              />
            ) : (
              <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 max-h-[500px] overflow-y-auto">
                <SchemaDrivenRenderer
                  contentJson={contentJson}
                  title={title || 'Náhled modulu'}
                  category={category}
                />
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 border border-slate-300 text-slate-700 bg-white hover:bg-slate-50 rounded-xl text-xs font-bold cursor-pointer"
            >
              Zrušit
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-200 flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Ukládám...' : editingId ? 'Uložit změny' : 'Vytvořit modul'}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
