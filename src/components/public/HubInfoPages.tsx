import React from 'react';
import { SeoHead } from './SeoHead';

// Obsahové stránky pro slugy, které dřív ukazovaly generickou
// placeholder šablonu z CMS (/synthesis-hub, /zivotni-situace).
interface Props { onNavigate?: (path: string) => void }

const LinkCard: React.FC<{ title: string; description: string; path: string; onNavigate?: (p: string) => void }> = ({ title, description, path, onNavigate }) => (
  <a
    href={path}
    onClick={(e) => { if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); onNavigate(path); } }}
    className="text-left bg-white rounded-2xl p-5 border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all cursor-pointer"
  >
    <span className="font-bold text-slate-900 block mb-1">{title}</span>
    <span className="text-sm text-slate-600 block">{description}</span>
  </a>
);

export const ZivotniSituacePage: React.FC<Props> = ({ onNavigate }) => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <SeoHead title="Životní situace" description="Rozcestník podle životní situace: rozchod, péče o dítě, OSPOD a krizová pomoc." canonicalPath="/zivotni-situace" />
    <h1 className="text-3xl sm:text-4xl font-black text-slate-900 mb-4">Životní situace</h1>
    <p className="text-slate-600 leading-relaxed mb-8 max-w-3xl">
      Každá rodinná situace má svůj postup. Vyberte tu, která se vás právě týká,
      a projděte si klidné, věcné kroky. Všechno na tomto webu míří k jednomu:
      dítě má právo na oba rodiče a rodiče mají právo na férové jednání.
    </p>
    <div className="grid sm:grid-cols-2 gap-4">
      <LinkCard title="Právě jsme se rozešli" description="První kroky po rozchodu, SOS plán a co si připravit." path="/sos-plan" onNavigate={onNavigate} />
      <LinkCard title="Řešíme péči a kontakt" description="Opatrovnická agenda od návrhu po rozhodnutí soudu." path="/opatrovnicka-agenda" onNavigate={onNavigate} />
      <LinkCard title="Jednám s OSPOD" description="Průvodce jednáním s orgánem sociálně-právní ochrany dětí." path="/ospod-a-z" onNavigate={onNavigate} />
      <LinkCard title="Dítě je uprostřed konfliktu" description="Jak chránit dítě před dospělým sporem." path="/dite-v-konfliktu" onNavigate={onNavigate} />
      <LinkCard title="Druhý rodič o mně tvrdí nepravdy" description="Věcné reakce na častá tvrzení u soudu a OSPOD." path="/tvrzeni-druheho-rodice" onNavigate={onNavigate} />
      <LinkCard title="Potřebuji pomoc okamžitě" description="Krizové linky a okamžitá opora." path="/krizova-pomoc" onNavigate={onNavigate} />
      <LinkCard title="Projekty pro děti a rodinu" description="Rodina Sama a další projekty ekosystému Synthesis." path="/projekty" onNavigate={onNavigate} />
    </div>
    <p className="text-sm text-slate-500 mt-8">
      Obsah webu je orientační a nenahrazuje právní poradenství. Odborná revize obsahu probíhá.
    </p>
  </div>
);

export const SynthesisHubPage: React.FC<Props> = ({ onNavigate }) => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
    <h1 className="text-3xl sm:text-4xl font-black text-slate-900 mb-4">Synthesis Hub</h1>
    <p className="text-slate-600 leading-relaxed mb-8 max-w-3xl">
      Táta má právo je součástí ekosystému Synthesis. Jednotlivé projekty sdílejí
      účet, správu a pravidla, aby pomoc byla přehledná a bezpečná.
    </p>
    <div className="grid sm:grid-cols-2 gap-4">
      <LinkCard title="O projektu Táta má právo" description="Proč projekt vznikl a komu pomáhá." path="/o-projektu" onNavigate={onNavigate} />
      <LinkCard title="Dobrovolnictví" description="Zapojte se jako dobrovolník nebo mentor." path="/dobrovolnictvi" onNavigate={onNavigate} />
      <LinkCard title="Partneři" description="Kdo projekt podporuje." path="/partneri" onNavigate={onNavigate} />
      <LinkCard title="Kontakt" description="Napište nám." path="/kontakt" onNavigate={onNavigate} />
    </div>
  </div>
);
