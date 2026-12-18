import React from 'react';
import {
  Activity,
  RefreshCw,
  PlayCircle,
  AlertCircle,
  Bot,
  Layers,
  Zap,
  BarChart3,
  Clock,
  Sparkles,
} from 'lucide-react';
import type { QADashboardState } from './useQADashboard';

export const QAHeader: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    activeTab, runs, registryItems, latestRun,
    discovering, auditing, isIncrementalAudit, auditStep,
    runningAI, handleRunAIAnalysis, handleTabChange, handleDiscover,
    handleRunQA, pipelineSteps,
  } = qa;
  return (
    <>
  {/* Top QA Header */}
  <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800">
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-bold uppercase tracking-wider">
            SYNTHESIS QA & FUNCTIONAL AUDIT
          </span>
          <span className="text-xs text-slate-400 font-mono">
            Commit: {latestRun?.commitSha || 'main-HEAD'}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
          <Activity className="w-8 h-8 text-purple-400" />
          Quality Assurance & AI Analyst
        </h1>
        <p className="text-xs text-slate-400 mt-1 max-w-2xl">
          Plně automatizovaný 10-krokový auditovací systém s AI bezpečnostním a architektonickým analytikem.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={handleDiscover}
          disabled={discovering || auditing || runningAI}
          className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border border-slate-700 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${discovering ? 'animate-spin' : ''}`} />
          Discovery
        </button>
        <button
          onClick={() => handleRunQA(true)}
          disabled={discovering || auditing || runningAI}
          className="px-5 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-2xl text-xs font-black transition-all flex items-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-50 cursor-pointer"
        >
          <Zap className={`w-4 h-4 ${auditing && isIncrementalAudit ? 'animate-bounce' : ''}`} />
          {auditing && isIncrementalAudit ? 'PROVÁDÍM INCREMENTAL QA...' : '▶ RUN INCREMENTAL QA'}
        </button>
        <button
          onClick={() => handleRunQA(false)}
          disabled={discovering || auditing || runningAI}
          className="px-5 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-2xl text-xs font-black transition-all flex items-center gap-2 shadow-lg shadow-purple-600/30 disabled:opacity-50 cursor-pointer"
        >
          <PlayCircle className={`w-4 h-4 ${auditing && !isIncrementalAudit ? 'animate-bounce' : ''}`} />
          {auditing && !isIncrementalAudit ? 'PROVÁDÍM FULL QA...' : '▶ RUN FULL QA'}
        </button>
        <button
          onClick={handleRunAIAnalysis}
          disabled={discovering || auditing || runningAI}
          className="px-5 py-3 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white rounded-2xl text-xs font-black transition-all flex items-center gap-2 shadow-lg shadow-pink-600/30 disabled:opacity-50 cursor-pointer"
        >
          <Bot className={`w-4 h-4 ${runningAI ? 'animate-spin' : ''}`} />
          {runningAI ? 'PROVÁDÍM AI ANALÝZU...' : '▶ RUN AI ANALYSIS'}
        </button>
      </div>
    </div>

    {/* Audit Stepper visualizer */}
    {auditing && (
      <div className="mt-6 pt-6 border-t border-slate-800 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-purple-300">
          <span>Běží {isIncrementalAudit ? 'Inkrementální' : 'Kompletní'} 10-krokový proces auditu...</span>
          <span>Krok {auditStep} z 10</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-10 gap-1.5">
          {pipelineSteps.map((step, idx) => {
            const stepNum = idx + 1;
            const isCurrent = auditStep === stepNum;
            const isPassed = auditStep > stepNum;
            return (
              <div
                key={step}
                className={`p-2 rounded-xl border text-[10px] text-center font-bold transition-all ${
                  isPassed
                    ? 'bg-purple-950/80 border-purple-500/50 text-purple-200'
                    : isCurrent
                    ? 'bg-purple-600 border-purple-400 text-white animate-pulse'
                    : 'bg-slate-950 border-slate-800 text-slate-600'
                }`}
              >
                {step}
              </div>
            );
          })}
        </div>
      </div>
    )}
  </div>

  {/* Sub-Navigation Tabs */}
  <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1">
    <button
      onClick={() => handleTabChange('dashboard')}
      className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
        activeTab === 'dashboard'
          ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <BarChart3 className="w-4 h-4" />
      Přehled QA (/administrace/qa)
    </button>

    <button
      onClick={() => handleTabChange('registry')}
      className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
        activeTab === 'registry'
          ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Layers className="w-4 h-4" />
      QA Registr & Závislosti ({registryItems.length})
    </button>

    <button
      onClick={() => handleTabChange('runs')}
      className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
        activeTab === 'runs'
          ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Clock className="w-4 h-4" />
      Historie & Porovnání (/administrace/qa/runs)
    </button>

    <button
      onClick={() => handleTabChange('findings')}
      className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
        activeTab === 'findings'
          ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <AlertCircle className="w-4 h-4" />
      Nálezy P0-P3 (/administrace/qa/findings)
    </button>

    <button
      onClick={() => handleTabChange('ai')}
      className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
        activeTab === 'ai'
          ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Bot className="w-4 h-4" />
      AI Audit Analyst (/administrace/qa/ai)
    </button>

    <button
      onClick={() => handleTabChange('copilot')}
      className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
        activeTab === 'copilot'
          ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
          : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
      Synthesis Admin Copilot (/administrace/qa/copilot)
    </button>
  </div>

    </>
  );
};
