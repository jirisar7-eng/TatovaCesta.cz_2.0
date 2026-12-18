import React from 'react';
import {
  Sliders,
  Save,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsSimulationTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, saving, formSettings, setFormSettings, handleSaveSettings } = analytics;
  return (
    <>
      {/* TAB 9: SIMULATION SETTINGS */}
      {activeTab === 'simulation' && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-blue-900" />
              Nastavení a Správa Prezentační Simulace
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Simulace slouží výhradně pro veřejný widget na hlavní stránce. Změna těchto hodnot nikdy neovlivní ani
              nezapíše falešné řádky do databáze reálných událostí.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
            {/* Toggle Switches */}
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-slate-900">Zobrazovat widget aktivity na portálu</h4>
                  <p className="text-2xs text-slate-500">Povolí nebo skryje spodní informační panel pro veřejnost.</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFormSettings((prev) => ({ ...prev, publicStatsEnabled: !prev.publicStatsEnabled }))
                  }
                  className="text-slate-700 hover:text-blue-900 transition-colors"
                >
                  {formSettings.publicStatsEnabled ? (
                    <ToggleRight className="w-8 h-8 text-blue-900" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-400" />
                  )}
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-slate-900">Aktivovat simulaci aktivity</h4>
                  <p className="text-2xs text-slate-500">
                    Navýší čísla na veřejném widgetu o matematicky modelovanou návštěvnost.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFormSettings((prev) => ({
                      ...prev,
                      simulatedActivityEnabled: !prev.simulatedActivityEnabled,
                    }))
                  }
                  className="text-slate-700 hover:text-blue-900 transition-colors"
                >
                  {formSettings.simulatedActivityEnabled ? (
                    <ToggleRight className="w-8 h-8 text-amber-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Numeric controls */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Násobič simulace (Multiplier): {formSettings.simulationMultiplier}×
                </label>
                <input
                  type="range"
                  min="0.1"
                  max="10"
                  step="0.1"
                  value={formSettings.simulationMultiplier}
                  onChange={(e) =>
                    setFormSettings((prev) => ({ ...prev, simulationMultiplier: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-blue-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Min. simulovaných návštěvníků</label>
                  <input
                    type="number"
                    value={formSettings.simulationMin}
                    onChange={(e) =>
                      setFormSettings((prev) => ({ ...prev, simulationMin: parseInt(e.target.value) || 0 }))
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Max. simulovaných návštěvníků</label>
                  <input
                    type="number"
                    value={formSettings.simulationMax}
                    onChange={(e) =>
                      setFormSettings((prev) => ({ ...prev, simulationMax: parseInt(e.target.value) || 0 }))
                    }
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              onClick={() => handleSaveSettings()}
              disabled={saving}
              className="px-6 py-2.5 rounded-2xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs transition-colors flex items-center gap-2 shadow-sm"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Ukládám nastavení...' : 'Uložit nastavení simulace'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
