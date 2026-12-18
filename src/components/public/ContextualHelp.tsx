import React, { useState } from 'react';

// Kontextová nabídka pomoci podle tématu stránky (Jiří 18. 12. 2026):
// diskrétní pruh pod obsahem, ne rušivý chat. Odkazuje jen na existující
// veřejné stránky pomoci. Zavření platí pro danou stránku v rámci relace.
interface HelpLink { path: string; label: string }
interface HelpTopic { text: string; links: HelpLink[] }

const TOPICS: Record<string, HelpTopic> = {
  'ospod-a-z': { text: 'Čeká vás jednání na OSPOD?', links: [
    { path: '/ospod-a-z/co-si-pripravit', label: 'Checklist přípravy' },
    { path: '/centrum-formularu', label: 'Centrum formulářů' },
    { path: '/pravni-poradna', label: 'Právní poradna' } ] },
  'dokumentace-a-dokazy': { text: 'Potřebujete srovnat dokumentaci případu?', links: [
    { path: '/dokumentace-a-dokazy/chronologie', label: 'Chronologie případu' },
    { path: '/centrum-formularu', label: 'Centrum formulářů' } ] },
  'tvrzeni-druheho-rodice': { text: 'Reagujete na tvrzení druhého rodiče?', links: [
    { path: '/komunikace-biff', label: 'Komunikace BIFF' },
    { path: '/pravni-poradna', label: 'Právní poradna' } ] },
  'dite-v-konfliktu': { text: 'Je dítě vtažené do konfliktu?', links: [
    { path: '/krizova-pomoc', label: 'Krizová pomoc' },
    { path: '/komunikace-biff', label: 'Komunikace BIFF' } ] },
  'co-nedelat': { text: 'Nejste si jistí dalším krokem?', links: [
    { path: '/krizova-pomoc', label: 'Krizová pomoc' },
    { path: '/pravni-poradna', label: 'Právní poradna' } ] },
};

const DEFAULT_TOPIC: HelpTopic = { text: 'Můžu vám pomoci najít další krok?', links: [
  { path: '/krizova-pomoc', label: 'Krizová pomoc' },
  { path: '/pravni-poradna', label: 'Právní poradna' },
  { path: '/kontakt', label: 'Kontakt' } ] };

export const ContextualHelp: React.FC<{ slug: string; onNavigate?: (path: string) => void }> = ({ slug, onNavigate }) => {
  const [closed, setClosed] = useState(false);
  if (closed || slug === 'krizova-pomoc' || slug === 'kontakt') return null;
  const topic = TOPICS[slug.split('/')[0]] || DEFAULT_TOPIC;
  return (
    <aside aria-label="Nabídka pomoci" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center gap-3">
        <p className="font-bold text-slate-900 mr-1">Můžu vám pomoci? <span className="font-normal text-slate-600">{topic.text}</span></p>
        {topic.links.map((l) => (
          <button key={l.path} onClick={() => onNavigate && onNavigate(l.path)}
            className="text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-full px-4 py-2 cursor-pointer">
            {l.label}
          </button>
        ))}
        <button onClick={() => setClosed(true)} aria-label="Zavřít nabídku pomoci"
          className="ml-auto text-slate-400 hover:text-slate-700 text-lg leading-none cursor-pointer">✕</button>
      </div>
    </aside>
  );
};
