import React from 'react';
import { ShieldCheck, FileText, GitBranch, CheckCircle2, Settings, Plus, X, AlertCircle, FileCode } from 'lucide-react';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceHeader: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { activeTab, setActiveTab, docs, selectedDocDetail, consents, message, setMessage, setShowNewDocModal, setShowNewVersionModal, setNewVersionData } = c;
  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-blue-100 text-blue-900 font-bold text-[10px] tracking-wider uppercase">
              Administrace
            </span>
            <span className="text-slate-400 text-xs">/</span>
            <span className="text-xs font-semibold text-slate-600">Compliance Center</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5 mt-1">
            <ShieldCheck className="w-7 h-7 text-blue-900" />
            Compliance Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Správa právních dokumentů, verzování, uživatelských souhlasů a právního nastavení portálu.
          </p>
        </div>

        {activeTab === 'docs' && (
          <button
            onClick={() => setShowNewDocModal(true)}
            className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Vytvořit dokument
          </button>
        )}

        {activeTab === 'versions' && (
          <button
            onClick={() => {
              const currentVer = selectedDocDetail?.versions?.[0]?.version || '1.0.0';
              const parts = currentVer.split('.');
              const nextVer = parts.length === 3 ? `${parts[0]}.${parseInt(parts[1]) + 1}.0` : `${currentVer}.1`;
              setNewVersionData({
                version: nextVer,
                content: selectedDocDetail?.currentVersion?.content || '',
                status: 'PUBLISHED',
                effectiveDate: new Date().toISOString().split('T')[0],
              });
              setShowNewVersionModal(true);
            }}
            className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition-colors"
          >
            <GitBranch className="w-4 h-4" />
            Vytvořit novou verzi
          </button>
        )}
      </div>

      {/* Alert Messages */}
      {message && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="hover:opacity-70">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 gap-1 overflow-x-auto">
        <button
          onClick={() => setActiveTab('docs')}
          className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'docs'
              ? 'border-blue-900 text-blue-900 bg-blue-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          Dokumenty ({docs.length})
        </button>

        <button
          onClick={() => setActiveTab('versions')}
          className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'versions'
              ? 'border-blue-900 text-blue-900 bg-blue-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          Verze a historie
        </button>

        <button
          onClick={() => setActiveTab('drafts')}
          className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'drafts'
              ? 'border-amber-600 text-amber-900 bg-amber-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <FileCode className="w-4 h-4 text-amber-600" />
          Legal Pack 2.0 (Draft Preview)
          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-200 text-amber-900 border border-amber-300">
            DRAFT
          </span>
        </button>

        <button
          onClick={() => setActiveTab('consents')}
          className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'consents'
              ? 'border-blue-900 text-blue-900 bg-blue-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          Souhlasy ({consents.length})
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-all ${
            activeTab === 'settings'
              ? 'border-blue-900 text-blue-900 bg-blue-50/50'
              : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Settings className="w-4 h-4" />
          Nastavení
        </button>
      </div>
    </>
  );
};
