import React from 'react';
import {
  Plus,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react';
import type { MailcowState } from './useMailcowManager';

export const CreateMailboxCard: React.FC<{ mailcow: MailcowState }> = ({ mailcow }) => {
  const {
    loading,
    formName,
    setFormName,
    formLocalPart,
    setFormLocalPart,
    formPassword,
    setFormPassword,
    showPassword,
    setShowPassword,
    formQuota,
    setFormQuota,
    isSubmitting,
    handleGenerateFormPassword,
    handleCreate,
  } = mailcow;

  return (
    <>
      {/* Create New Mailbox Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs" id="mailcow-create-card">
        <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-blue-600" />
          Vytvořit novou schránku @tatovacesta.cz
        </h3>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                E-mailová adresa (local part)
              </label>
              <div className="flex items-center">
                <input
                  id="mailcow-localpart-input"
                  type="text"
                  value={formLocalPart}
                  onChange={(e) => setFormLocalPart(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ''))}
                  placeholder="např. jan.novak"
                  className="w-full px-3 py-2 border border-r-0 border-slate-200 rounded-l-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                  required
                />
                <span className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-r-xl text-xs font-mono text-slate-600 select-none">
                  @tatovacesta.cz
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Jméno držitele schránky
              </label>
              <input
                id="mailcow-name-input"
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Jan Novák"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Heslo schránky
              </label>
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1">
                  <input
                    id="mailcow-password-input"
                    type={showPassword ? 'text' : 'password'}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    placeholder="Bezpečné heslo"
                    className="w-full pl-3 pr-8 py-2 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    title={showPassword ? 'Skrýt heslo' : 'Zobrazit heslo'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateFormPassword}
                  className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] font-bold shrink-0 transition-colors cursor-pointer"
                  title="Vygenerovat silné náhodné heslo"
                >
                  Vygenerovat
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Kvóta (velikost schránky)
              </label>
              <select
                id="mailcow-quota-select"
                value={formQuota}
                onChange={(e) => setFormQuota(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
              >
                <option value={1024}>1 GB (Základní)</option>
                <option value={2048}>2 GB</option>
                <option value={3072}>3 GB (Doporučeno)</option>
                <option value={5120}>5 GB</option>
                <option value={10240}>10 GB (Velká)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              id="mailcow-create-submit-btn"
              type="submit"
              disabled={isSubmitting || loading}
              className="w-full sm:w-auto px-5 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors disabled:bg-blue-400 cursor-pointer flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Vytvářím schránku...</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Vytvořit schránku</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  );
};
