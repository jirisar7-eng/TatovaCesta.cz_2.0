import React from 'react';
import { Clock, CheckCircle2, Info, Compass, Baby, Heart, Shield, MessageSquare } from 'lucide-react';

export const CareHubNewbornSection: React.FC = () => {
  return (
    <>
      {/* NOVOROZENEC: PRVNÍ TÝDNY (0–1 ROK) */}
      <div id="sec-novorozenec" className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6 scroll-mt-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold uppercase">
            <Baby className="w-4 h-4 text-rose-600" />
            <span>Novorozenec a kojenec (0–1 rok)</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            🍼 Novorozenec: první týdny a měsíce
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Vývoj v prvním roce života vyžaduje citlivý a flexibilní přístup. Níže uvedená doporučení mají orientační charakter; konkrétní uspořádání je vhodné zohlednit podle potřeb dítěte a po konzultaci s odborníkem (pediatrem, dětským psychologem).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm">Bezpečné prostředí dítěte</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kojenci a novorozenci si vytvářejí citovou vazbu (attachment) prostřednictvím předvídatelné a citlivé péče. Může být vhodné, aby dítě zažívalo klidné a bezpečné reakce od obou rodičů bez přítomnosti napětí či konfliktu dospělých.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <Baby className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm">Krmení a výživa</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Je vhodné respektovat výživové potřeby dítěte (kojení, odsáté mateřské mléko v lahvičce, umělá výživa či příkrmy). Vzájemná dohoda rodičů pomáhá předcházet tlaku na kojící matku i vyčleňování otce z každodenní péče.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <Clock className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm">Spánek a denní rytmus</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Pravidelné spánkové rituály při ukládání a usínání v přítomnosti otce posilují pocit bezpečí. Podle odborných výzkumů (Warshak 2014, Fabricius & Suh 2017) může postupně nastavená večerní a noční péče otce přispívat k bezpečné vazbě bez narušení stability dítěte.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm">Hygiena, chování a kontakt</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Přebalování, koupání, stimulace smyslů, nošení a chování na rukou jsou přirozenou součástí budování vztahu. Aktivní zapojení otce od prvních týdnů posiluje jeho rodičovskou jistotu i pocit důvěry dítěte.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm">Předávání a adaptace</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              U nejmenších dětí může být vhodné začínat častějšími, ale kratšími úseky péče a rozsah péče postupně rozšiřovat podle reakcí a věku dítěte. Předávání by mělo probíhat v klidné atmosféře bez spěchu.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-slate-900 text-sm">Sdílení informací</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sdílení praktických informací o časech krmení, spánku, stolici, teplotách nebo prořezávání zubů pomáhá udržet kontinuitu péče a zajišťuje, že se dítě v obou domovech cítí bezpečně a pohodlně.
            </p>
          </div>
        </div>

        {/* PRAKTICKÝ BOX PŘEDÁVÁNÍ U KOJENCE */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-blue-950 text-sm flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600" />
            Při předání malého dítěte si mohou rodiče předat:
          </h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-blue-900">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Kdy dítě naposledy jedlo a pilo</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Kdy naposledy spalo a jak dlouho</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Zda užívalo předepsané léky či kapky</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Zda se objevily neobvyklé potíže (teplota, pláč)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Co dítě aktuálně potřebuje (pleny, oblečení)</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Důležité informace od pediatra</span>
            </li>
          </ul>
        </div>
      </div>
    </>
  );
};
