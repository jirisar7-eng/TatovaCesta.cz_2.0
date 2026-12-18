import React from 'react';
import { ShieldCheck, CheckCircle2, Lock } from 'lucide-react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const SignatureForm: React.FC<{ agreement: VolunteerAgreementState; onNavigate?: (path: string) => void }> = ({ agreement, onNavigate }) => {
  const { signSuccessMessage, signError, isAuthenticated, handleSignAgreement, readAllPages, setReadAllPages, signatureText, setSignatureText, contractId, timestamp, signLoading, isSigned } = agreement;

  return (
    <>
        {/* Interactive Electronic Acceptance & Signature Form (Hidden during print) */}
        <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl space-y-6 print:hidden">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center font-bold">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight">Elektronický Akceptační Formulář</h3>
              <p className="text-xs text-slate-300">
                Svým podpisy níže stvrzujete přistoupení k Dohodě o dobrovolné spolupráci v plném rozsahu.
              </p>
            </div>
          </div>

          {!isAuthenticated && (
            <div className="bg-amber-900/60 border border-amber-500 text-amber-100 p-4 rounded-2xl text-xs font-semibold flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                Dohodu lze elektronicky podepsat jen po přihlášení.
              </span>
              <button
                type="button"
                onClick={() => onNavigate?.('/login')}
                className="px-4 py-2 bg-white text-blue-950 font-bold rounded-xl hover:bg-blue-50 transition-all self-start sm:self-auto"
              >
                Přihlásit se
              </button>
            </div>
          )}

          {signError && (
            <div className="bg-rose-900/70 border border-rose-500 text-rose-100 p-4 rounded-2xl text-xs font-semibold">
              {signError}
            </div>
          )}

          {signSuccessMessage && (
            <div className="bg-emerald-900/80 border border-emerald-500 text-emerald-100 p-4 rounded-2xl text-xs font-semibold flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{signSuccessMessage}</span>
            </div>
          )}

          <form onSubmit={handleSignAgreement} className="space-y-5 text-xs">
            <label className="flex items-start gap-3 p-4 rounded-2xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-all">
              <input
                type="checkbox"
                required
                checked={readAllPages}
                onChange={(e) => setReadAllPages(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 mt-0.5"
              />
              <span className="text-slate-200 leading-relaxed font-medium">
                Stvrzuji, že jsem si tuto Dohodu o dobrovolné spolupráci, mlčenlivosti, ochraně informací, licenci k výstupům a GDPR ve všech <strong>5 částech</strong> důkladně přečetl/a, rozumným ustanovením rozumím a bezvýhradně s nimi souhlasím.
              </span>
            </label>

            <div>
              <label className="block font-bold text-slate-200 mb-1.5">
                Elektronický podpis (Napište své celé jméno a příjmení)
              </label>
              <input
                type="text"
                required
                value={signatureText}
                onChange={(e) => setSignatureText(e.target.value)}
                placeholder="např. Jan Novák"
                className="w-full px-4 py-3 rounded-2xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 font-mono font-bold text-sm"
              />
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-[11px] text-slate-400 font-mono">
                Digitální razítko: <strong className="text-blue-300">{contractId}</strong> • {timestamp}
              </div>

              <button
                type="submit"
                disabled={signLoading || isSigned || !isAuthenticated}
                className={`w-full sm:w-auto px-6 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                  isSigned
                    ? 'bg-emerald-600 text-white cursor-default shadow-md'
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg hover:shadow-blue-900/50'
                }`}
              >
                {signLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : isSigned ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Dohoda je platně podepsána</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Elektronicky podepsat a uložit e-Smlouvu</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
    </>
  );
};
