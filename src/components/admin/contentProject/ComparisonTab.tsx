import React from 'react';
import { CheckCircle2, Lightbulb } from 'lucide-react';
import type { ContentProjectState } from './useContentProjectCenter';

type Props = Pick<ContentProjectState, 'activeSubTab'>;

// Pravdivý stav k 19. 12. 2026 (verze 2.0.2). Dřívější verze této záložky
// tvrdila „100 % produkce“ a uváděla jako chybějící věci, které už dávno
// existují (offline režim, notifikace) — proto je obsah přepsaný podle
// skutečně nasazených funkcí a otevřených položek z auditů.
const HOTOVO: Array<{ title: string; text: string }> = [
  {
    title: '✅ Portál 2.0.2 nasazený a funkční',
    text: 'Veřejný portál, Můj případ, CoParent pro oba rodiče, soukromé zprávy, manuál všech funkcí s hledáním, přepracované menu, offline režim (PWA i Android aplikace) a veřejný changelog.',
  },
  {
    title: '✅ Notifikace systémové i e-mailem',
    text: 'Web Push i e-mail podle 11 kategorií v profilu: termíny a lhůty 24 hodin předem, CoParent, odpověď Sofie a soukromé zprávy. Bez obsahu zpráv a částek v notifikaci.',
  },
  {
    title: '✅ Přihlášení a zabezpečení',
    text: 'Heslo, Google/Microsoft, dvoufázové ověření a přihlášení otiskem prstu (passkey) bez dalšího kódu. Trezor tajemství jen pro majitele s 2FA.',
  },
  {
    title: '✅ Kalkulačka výživného a registr subjektů',
    text: 'Orientační výpočet podle doporučujících tabulek Ministerstva spravedlnosti (nejde o oficiální výpočet) a registr institucí se stránkováním. Data registru u zdroje ještě čekají na vyčištění.',
  },
  {
    title: '✅ Jazyky, bannery a vyhledávače',
    text: 'Stránka /jazyky v 12 jazycích pro národnosti žijící v ČR (celý portál zůstává český), 6 stylů bannerů pro partnery a IndexNow pro Seznam/Bing/Yandex.',
  },
];

const CHYBI: Array<{ title: string; text: string }> = [
  {
    title: '💡 Odborná a právní revize obsahu',
    text: 'Právní texty, judikatura a vzory čekají na revizi advokátem. Do té doby portál pravdivě uvádí, že informace nejsou právní poradenství.',
  },
  {
    title: '💡 Schválený AI model pro okamžité odpovědi',
    text: 'Bez schváleného modelu v AI Control Center okamžitý režim pravdivě hlásí nedostupnost a složitější dotazy jdou do fronty pro Sofii.',
  },
  {
    title: '💡 Samoobslužný reset hesla',
    text: 'V backendu zatím neexistuje; zapomenuté heslo se řeší přes kontakt z e-mailu účtu. Potřebuje token a revokaci session.',
  },
  {
    title: '💡 Dokončení simulace reálného uživatele a test na zařízení',
    text: 'První průchod našel 17 chyb, opravených a nasazených. Zbývají role přihlášeného a mobilního uživatele, hloubkový průchod a ověření na telefonu a tabletu. QA verdikt je dál NOT PRODUCTION READY.',
  },
  {
    title: '💡 Videotéka, data registru a napojení na Synthesis Control',
    text: 'Videotéka zatím nemá přehrávatelná videa, zdrojová data registru je potřeba vyčistit u importu a v Controlu zbývá API klíč projektu a heartbeat.',
  },
];

const Sloupec: React.FC<{
  nadpis: string;
  polozky: typeof HOTOVO;
  ton: 'emerald' | 'blue';
}> = ({ nadpis, polozky, ton }) => (
  <div className="space-y-4">
    <div className={`flex items-center gap-2 pb-2 border-b ${ton === 'emerald' ? 'border-emerald-200' : 'border-blue-200'}`}>
      {ton === 'emerald'
        ? <CheckCircle2 className="w-5 h-5 text-emerald-600" />
        : <Lightbulb className="w-5 h-5 text-blue-900" />}
      <h3 className={`text-sm font-extrabold ${ton === 'emerald' ? 'text-emerald-900' : 'text-blue-900'}`}>{nadpis}</h3>
    </div>
    <div className="space-y-3">
      {polozky.map((p) => (
        <div
          key={p.title}
          className={`p-4 rounded-2xl border text-sm space-y-1.5 ${
            ton === 'emerald' ? 'bg-emerald-50/40 border-emerald-200' : 'bg-blue-50/40 border-blue-200'
          }`}
        >
          <div className={`font-bold ${ton === 'emerald' ? 'text-emerald-950' : 'text-blue-950'}`}>{p.title}</div>
          <p className={`leading-relaxed ${ton === 'emerald' ? 'text-emerald-800' : 'text-blue-800'}`}>{p.text}</p>
        </div>
      ))}
    </div>
  </div>
);

export const ComparisonTab: React.FC<Props> = ({ activeSubTab }) => {
  return (
    <>
      {activeSubTab === 'comparison' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Srovnávací matice: Co máme vs. Co ještě chybí
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Pravdivý stav k 19. 12. 2026, verze 2.0.2. Hotové funkce jsou nasazené;
              chybějící položky jsou otevřené z auditů a simulace reálného uživatele.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Sloupec nadpis="CO PORTÁL UŽ OBSAHUJE (NASAZENO)" polozky={HOTOVO} ton="emerald" />
            <Sloupec nadpis="CO JEŠTĚ CHYBÍ (OTEVŘENÉ)" polozky={CHYBI} ton="blue" />
          </div>
        </div>
      )}
    </>
  );
};
