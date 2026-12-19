import React from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  Database,
  Plus,
  RefreshCw,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type { useMyCasePage } from './useMyCasePage';

type MyCasePageState = ReturnType<typeof useMyCasePage>;

type MyCaseHeaderProps = Omit<
  Pick<
    MyCasePageState,
    | 'currentUser'
    | 'activeCase'
    | 'cases'
    | 'setActiveCase'
    | 'offlineSync'
    | 'setActiveTab'
    | 'setIsCreatingCase'
    | 'loadCases'
    | 'loading'
    | 'handleCreateFictionalCase'
    | 'handleDeleteCase'
  >,
  'currentUser'
> & {
  currentUser: NonNullable<MyCasePageState['currentUser']>;
};

export const MyCaseHeader: React.FC<MyCaseHeaderProps> = ({
  currentUser,
  activeCase,
  cases,
  setActiveCase,
  offlineSync,
  setActiveTab,
  setIsCreatingCase,
  loadCases,
  loading,
  handleCreateFictionalCase,
  handleDeleteCase,
}) => {
  return (
    <>
    {/* Top Header Bar */}
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-blue-900 text-white flex items-center justify-center font-black shadow-sm">
          <Briefcase className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-900">
              {activeCase ? activeCase.title : 'Osobní klientská složka otce'}
            </h1>
            {activeCase?.caseNumber && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-blue-50 text-blue-800 border border-blue-200">
                {activeCase.caseNumber}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Přihlášen: <strong className="text-slate-800">{currentUser.name}</strong> • Zabezpečená složka spisové agendy
          </p>
        </div>
      </div>

      {/* Case Selector and Actions */}
      <div className="flex flex-wrap items-center gap-2">
        {cases.length > 1 && (
          <select
            value={activeCase?.id || ''}
            onChange={(e) => {
              const found = cases.find((c) => c.id === e.target.value);
              if (found) setActiveCase(found);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-blue-600 outline-hidden"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                📁 {c.title} ({c.caseNumber || 'bez sp. zn.'})
              </option>
            ))}
          </select>
        )}

        
        {/* Rozbalitelný detail (Dropdown) pro stav synchronizace */}
        <div className="relative group">
          <button
            onClick={() => setActiveTab('offline-sync')}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              offlineSync.syncStatus === 'ONLINE' && offlineSync.queue.length === 0
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                : (offlineSync.syncStatus === 'OFFLINE' || offlineSync.queue.length > 0)
                ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                : offlineSync.syncStatus === 'SYNCHRONIZUJE'
                ? 'bg-blue-50 text-blue-900 border-blue-200 hover:bg-blue-100'
                : offlineSync.syncStatus === 'KONFLIKT'
                ? 'bg-purple-50 text-purple-900 border-purple-200 hover:bg-purple-100'
                : 'bg-rose-50 text-rose-900 border-rose-200 hover:bg-rose-100'
            }`}
            title="Stav offline synchronizace"
          >
            {offlineSync.syncStatus === 'ONLINE' && offlineSync.queue.length === 0 ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            ) : offlineSync.syncStatus === 'OFFLINE' || offlineSync.syncStatus === 'ČEKÁ NA PŘIPOJENÍ' ? (
              <WifiOff className="w-3.5 h-3.5 text-amber-600" />
            ) : offlineSync.syncStatus === 'SYNCHRONIZUJE' ? (
              <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin" />
            ) : offlineSync.syncStatus === 'KONFLIKT' ? (
              <AlertTriangle className="w-3.5 h-3.5 text-purple-600" />
            ) : offlineSync.queue.length > 0 ? (
               <Clock className="w-3.5 h-3.5 text-amber-600" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-rose-600" />
            )}
            <span className="hidden sm:inline">
              {offlineSync.isLocked ? 'Offline trezor zamčen' : offlineSync.syncStatus === 'ONLINE' && offlineSync.queue.length === 0 && 'Fronta prázdná'}
              {offlineSync.syncStatus === 'ONLINE' && offlineSync.queue.length > 0 && 'Čeká na synchronizaci'}
              {(offlineSync.syncStatus === 'OFFLINE' || offlineSync.syncStatus === 'ČEKÁ NA PŘIPOJENÍ') && 'Offline'}
              {offlineSync.syncStatus === 'SYNCHRONIZUJE' && 'Synchronizace...'}
              {offlineSync.syncStatus === 'KONFLIKT' && 'Konflikt'}
              {offlineSync.syncStatus === 'CHYBA' && 'Chyba'}
            </span>
            {offlineSync.queue.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-slate-900 text-white">
                {offlineSync.queue.length}
              </span>
            )}
          </button>
          
          {/* Popover na hover (Rozbalitelný detail) */}
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
            <h4 className="font-bold text-slate-800 text-sm mb-2 flex items-center gap-2">
              <Database className="w-4 h-4 text-blue-600" />
              Stav synchronizace
            </h4>
            <div className="space-y-2 text-xs text-slate-600 mb-3">
              <p>
                <strong>Stav:</strong> {offlineSync.isLocked ? 'Offline trezor je zamčený, stav fronty není známý.' : offlineSync.syncStatus === 'ONLINE' && offlineSync.queue.length === 0 ? 'Ve frontě konceptů podání nic nečeká.' : offlineSync.queue.length > 0 ? 'Existují změny uložené pouze lokálně.' : 'Offline režim.'}
              </p>
              <p>
                <strong>Čekající změny:</strong> {offlineSync.queue.length}
              </p>
              {offlineSync.lastSyncTime && (
                <p>
                  <strong>Poslední sync:</strong> {new Date(offlineSync.lastSyncTime).toLocaleTimeString('cs-CZ')}
                </p>
              )}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab('offline-sync');
              }}
              className="w-full py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl font-bold text-xs border border-slate-200 transition-colors"
            >
              Otevřít přehled synchronizace
            </button>
          </div>
        </div>


        <button
          onClick={() => setIsCreatingCase(true)}
          className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Nový spis
        </button>

        <button
          onClick={() => handleCreateFictionalCase().catch((e) => alert(e.message))}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold transition-colors cursor-pointer"
          title="Vytvoří ukázkový spis se zcela vymyšlenými údaji"
        >
          Fiktivní spis
        </button>

        {activeCase && (
          <button
            onClick={() => handleDeleteCase().catch((e) => alert(e.message))}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-900 text-xs font-bold transition-colors cursor-pointer"
          >
            Smazat spis
          </button>
        )}

        <button
          onClick={loadCases}
          disabled={loading}
          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
          title="Aktualizovat data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
    </>
  );
};
