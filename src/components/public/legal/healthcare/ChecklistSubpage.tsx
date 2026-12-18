import React, { useState, useEffect } from 'react';
import { SeoHead } from '../../SeoHead';
import {
  ArrowLeft,
  Stethoscope,
  Scale,
  FileText,
  MessageSquare,
  Activity,
  Thermometer,
  Briefcase,
  Share2,
  CheckSquare,
  Users,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Printer,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Building2,
  Clock,
  HeartPulse,
  Info
} from 'lucide-react';
import { SubpageProps, SubpageHeader, SubpageFooter } from './shared';

export const ChecklistSubpage: React.FC<SubpageProps> = ({ onNavigate }) => {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem('zdravotni_pece_checklist');
      if (saved) {
        setCheckedItems(JSON.parse(saved));
      }
    } catch (e) {}
  }, []);

  const toggleItem = (id: string) => {
    const next = { ...checkedItems, [id]: !checkedItems[id] };
    setCheckedItems(next);
    try {
      localStorage.setItem('zdravotni_pece_checklist', JSON.stringify(next));
    } catch (e) {}
  };

  const resetChecklist = () => {
    setCheckedItems({});
    try {
      localStorage.removeItem('zdravotni_pece_checklist');
    } catch (e) {}
  };

  const items = [
    { id: 'item1', text: 'Mám aktuální informace o zdravotním stavu dítěte.' },
    { id: 'item2', text: 'Znám termín další kontroly či očkování.' },
    { id: 'item3', text: 'Znám aktuální pokyny ošetřujícího zdravotníka.' },
    { id: 'item4', text: 'Mám informace potřebné pro bezpečnou denní péči.' },
    { id: 'item5', text: 'Vím, kde získat zdravotnickou dokumentaci.' },
    { id: 'item6', text: 'Vím, kam se obrátit při zdravotním problému či nesoučinnosti.' }
  ];

  const completedCount = Object.values(checkedItems).filter(Boolean).length;

  return (
    <div className="space-y-8 pt-4 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
      <SeoHead
        title="Rodičovský checklist zdravotní péče"
        description="Interaktivní rodičovský kontrolní seznam kroků při zdravotní péči o dítě s lokálním ukládáním bez PII."
        canonicalPath="/zdravotni-pece/checklist"
      />

      <SubpageHeader
        title="Interaktivní rodičovský checklist"
        badge="Checklist"
        description="Kontrolní seznam pro ověření, že máte k dispozici všechny podstatné informace pro bezpečnou péči o dítě."
        icon={<CheckSquare className="w-4 h-4 text-teal-400" />}
        onNavigate={onNavigate}
      />

      <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-teal-600" /> Kontrolní body ({completedCount}/{items.length})
          </h2>
          {completedCount > 0 && (
            <button
              onClick={resetChecklist}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
            >
              Vynulovat checklist
            </button>
          )}
        </div>

        <div className="space-y-2">
          {items.map((item) => {
            const isChecked = !!checkedItems[item.id];
            return (
              <label
                key={item.id}
                onClick={() => toggleItem(item.id)}
                className={`flex items-start gap-3 p-4 rounded-xl border transition-all cursor-pointer ${
                  isChecked
                    ? 'bg-teal-50/80 border-teal-300 text-teal-950 font-medium'
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => {}}
                  className="mt-0.5 h-4 w-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500 cursor-pointer"
                />
                <span className="text-xs sm:text-sm leading-relaxed">{item.text}</span>
              </label>
            );
          })}
        </div>

        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px] text-slate-500 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
          <span><strong>Ochrana soukromí:</strong> Stav checklistu se ukládá výhradně v prohlížeči (localStorage). Nezaznamenávají se žádná jména, diagnózy ani osobní údaje (0 PII).</span>
        </div>
      </section>

      <SubpageFooter
        sources={['Metodika Synthesis Hub pro rodičovskou orientaci ve zdravotnictví']}
        related={[
          { title: 'Práva rodiče', url: '/zdravotni-pece/prava-rodice', icon: <Scale className="w-4 h-4" /> },
          { title: 'Dokumentace', url: '/zdravotni-pece/dokumentace', icon: <FileText className="w-4 h-4" /> }
        ]}
        onNavigate={onNavigate}
      />
    </div>
  );
};

