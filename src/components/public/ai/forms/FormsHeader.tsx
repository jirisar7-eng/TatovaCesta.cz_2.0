import React from 'react';
import { FileCode, Printer, UserCheck, ShieldCheck, AlertCircle } from 'lucide-react';
import { AiFormsState } from './useAiForms';

type FormsHeaderProps = Pick<AiFormsState, 'currentUser' | 'handlePrintPdf'> & { onNavigate?: (path: string) => void };

export const FormsHeader: React.FC<FormsHeaderProps> = ({ currentUser, handlePrintPdf, onNavigate }) => (
  <>
    {/* Header Banner */}
    <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-indigo-900/50 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-indigo-400/30">
              <FileCode className="w-3.5 h-3.5 text-indigo-400" /> Orientační vzory podání — čekají na odbornou revizi
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border border-emerald-400/30">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Citace ověřte v e-Sbírce
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            AI Generátor Právních Formulářů & Podání
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Vyberte vzor podání, načtěte údaje ze svého profilu a připravte orientační návrh. Před odesláním si údaje i právní citace ověřte v e-Sbírce; vzory čekají na odbornou revizi a nejsou právním poradenstvím.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handlePrintPdf}
            className="px-4 py-2.5 bg-white text-slate-900 font-extrabold rounded-xl text-xs hover:bg-slate-100 transition-all flex items-center gap-2 shadow-md cursor-pointer"
          >
            <Printer className="w-4 h-4 text-indigo-600" />
            <span>Vytisknout / Export PDF</span>
          </button>
        </div>
      </div>
    </div>

    {/* Auth Profile Notice Banner */}
    {!currentUser ? (
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-amber-900 text-xs">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block">Nejste přihlášeni</strong>
            <span>Pro automatické předvyplňování vašich údajů a údajů o dítěti se přihlaste, nebo zadejte údaje ručně níže.</span>
          </div>
        </div>
        {onNavigate && (
          <button
            onClick={() => onNavigate('/login')}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0"
          >
            Přihlásit se
          </button>
        )}
      </div>
    ) : (
      <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-indigo-950 text-xs">
        <div className="flex items-start gap-2.5">
          <UserCheck className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <strong className="font-bold block">Přihlášený uživatel: {currentUser.name} ({currentUser.email})</strong>
            <span>Vaše kontaktní údaje a informace o dětech byly automaticky předvyplněny z databáze vašeho profilu.</span>
          </div>
        </div>
        {onNavigate && (
          <button
            onClick={() => onNavigate('/portal/profil')}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0"
          >
            Upravit v Profilu
          </button>
        )}
      </div>
    )}
  </>
);
