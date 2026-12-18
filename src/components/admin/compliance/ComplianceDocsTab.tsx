import React from 'react';
import { Check, AlertTriangle } from 'lucide-react';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceDocsTab: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { activeTab, setActiveTab, docs, setSelectedDocKey } = c;
  return (
    <>
      {/* TAB 1: DOKUMENTY */}
      {activeTab === 'docs' && (
        <div className="space-y-6">
          {/* Automated Legal Compliance Status Checklist */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                AUTOMATED LEGAL COMPLIANCE STATUS CHECKLIST
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Systémová kontrola připravenosti a ochrany identifikačních údajů (Opatření proti falešným IČO).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { key: 'terms', label: '1. Podmínky užívání', desc: 'Vyloučení odpovědnosti' },
                { key: 'gdpr', label: '2. Ochrana soukromí (GDPR)', desc: 'Zpracování dat & DPO' },
                { key: 'cookies', label: '3. Cookie Policy', desc: 'Soubory cookie' },
                { key: 'legal', label: '4. Právní výhrada k vzorům', desc: 'Informativní rozcestník' },
                { key: 'volunteer_code', label: '5. Dobrovolnický kodex', desc: 'Ochrana rodin v tísni' },
                { key: 'ai_statement', label: '6. AI Policy', desc: 'Asistenční modely' },
                { key: 'dohoda-o-spolupraci', label: '7. e-Dohoda o spolupráci', desc: 'Dobrovolnická smlouva' },
              ].map((item) => {
                const doc = docs.find((d) => d.key === item.key);
                const hasPlaceholder = doc?.content?.includes('[REQUIRES_ADMIN_INPUT]') || doc?.content?.includes('{{GENERATED_ID}}') || doc?.content?.includes('{{USER_');
                
                let statusColor = 'bg-rose-50 border-rose-200 text-rose-800';
                let statusLabel = 'Chybí dokument';
                
                if (doc) {
                  if (hasPlaceholder) {
                    statusColor = 'bg-amber-50 border-amber-200 text-amber-800';
                    statusLabel = 'Vyžaduje reálné údaje';
                  } else {
                    statusColor = 'bg-emerald-50 border-emerald-200 text-emerald-800';
                    statusLabel = 'Kompletní & Produkční';
                  }
                }

                return (
                  <div key={item.key} className={`p-3.5 rounded-xl border text-xs flex flex-col justify-between space-y-3 ${statusColor}`}>
                    <div>
                      <strong className="block text-slate-900 text-xs font-bold">{item.label}</strong>
                      <span className="text-[10px] text-slate-500">{item.desc}</span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-black/5">
                      <span className="font-mono">v{doc?.version || '0.0.0'}</span>
                      <span className="font-bold uppercase tracking-wider">{statusLabel}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {docs.some(
            (d) =>
              d.content?.includes('[REQUIRES_ADMIN_INPUT]') ||
              d.content?.includes('{{GENERATED_ID}}') ||
              d.content?.includes('{{USER_')
          ) && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Některé dokumenty (zejména GDPR a Podmínky) stále obsahují zástupný text
                [REQUIRES_ADMIN_INPUT] místo reálných údajů provozovatele/správce. Tyto údaje
                musí doplnit administrátor podle skutečnosti a dokument nechat odborně
                zkontrolovat – systém je nesmí vymyslet. Do té doby dokument není kompletní,
                i když je publikovaný.
              </span>
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Správa základních dokumentů</h3>
                <p className="text-xs text-slate-500">Seznam aktuálních právních dokumentů a předpisů portálu</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-1 bg-slate-200 text-slate-700 rounded-md">
                Aktivních: {docs.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Klíč (Key)</th>
                    <th className="p-3.5">Název dokumentu</th>
                    <th className="p-3.5">Typ</th>
                    <th className="p-3.5">Aktuální verze</th>
                    <th className="p-3.5">Stav</th>
                    <th className="p-3.5">Datum účinnosti</th>
                    <th className="p-3.5 text-right">Akce</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {docs.map((doc) => (
                    <tr key={doc.key} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 font-mono text-slate-600 font-medium">{doc.key}</td>
                      <td className="p-3.5 font-semibold text-slate-900">{doc.title}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded font-mono text-[10px] font-semibold border border-blue-200">
                          {doc.type || 'TERMS'}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-slate-800">v{doc.version}</td>
                      <td className="p-3.5">
                        {(() => {
                          const hasPlaceholder =
                            doc.content?.includes('[REQUIRES_ADMIN_INPUT]') ||
                            doc.content?.includes('{{GENERATED_ID}}') ||
                            doc.content?.includes('{{USER_');
                          if (hasPlaceholder) {
                            return (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1 w-fit">
                                <AlertTriangle className="w-3 h-3" />
                                VYŽADUJE REÁLNÉ ÚDAJE
                              </span>
                            );
                          }
                          const published = !doc.status || doc.status === 'PUBLISHED';
                          return (
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold border flex items-center gap-1 w-fit ${
                                published
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                              {published ? 'PUBLIKOVÁNO' : doc.status}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="p-3.5 text-slate-500">{new Date(doc.effectiveDate).toLocaleDateString('cs-CZ')}</td>
                      <td className="p-3.5 text-right space-x-2">
                        <button
                          onClick={() => {
                            setSelectedDocKey(doc.key);
                            setActiveTab('versions');
                          }}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold transition-colors"
                        >
                          Verze & Historie
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
