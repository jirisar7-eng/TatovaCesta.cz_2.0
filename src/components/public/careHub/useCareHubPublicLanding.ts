import { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';

export function useCareHubPublicLanding(onNavigate?: (path: string) => void) {
  const { currentUser } = useAuth();
  
  // Interactive Care Ratio Calculator State
  const [selectedModel, setSelectedModel] = useState<'7-7' | '2-2-3' | '2-2-5-5' | 'extended'>('7-7');

  // Interactive Checklist State in LocalStorage
  const [checklist, setChecklist] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('pece_public_checklist');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pece_public_checklist', JSON.stringify(checklist));
    } catch {
      // Ignore storage error
    }
  }, [checklist]);

  const toggleCheckitem = (id: string) => {
    setChecklist(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const navigateTo = (path: string) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.history.pushState({}, '', path);
      window.dispatchEvent(new Event('popstate'));
    }
  };

  const handleCtaClick = () => {
    if (currentUser) {
      navigateTo('/portal/pece');
    } else {
      navigateTo('/login');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Model statistics calculation
  const getModelStats = () => {
    switch (selectedModel) {
      case '7-7':
        return {
          fatherDays: 14,
          motherDays: 14,
          fatherPercent: 50,
          motherPercent: 50,
          ageSuitability: '6 – 18 let (školní věk a dospívající)',
          handoversPerMonth: 4,
          description: 'Klasické střídání po týdnech se střídáním v pondělí ráno přímo ve škole či školce. Minimalizuje kontakt rodičů a poskytuje dítěti ucelený týdenní režim bez stěhování uprostřed školního týdne.',
          advantages: ['Nejmenší počet předání v měsíci (pouze 4x)', 'Předání ve škole eliminuje konflikty rodičů', 'Dítě má klid na školní přípravu na jednom místě'],
        };
      case '2-2-3':
        return {
          fatherDays: 14,
          motherDays: 14,
          fatherPercent: 50,
          motherPercent: 50,
          ageSuitability: '1 – 6 let (batolata a předškoláci)',
          handoversPerMonth: 10,
          description: 'Rotující dvoutýdenní cyklus (Po-Út táta, St-Čt máma, Pá-Ne táta; další týden obráceně). Zabraňuje dlouhému odloučení od kteréhokoliv z rodičů u dětí, které ještě nemají plně vyvinutý pojem o čase.',
          advantages: ['Maximální doba odloučení od rodiče je 2–3 dny', 'Vhodné pro citlivou adaptaci batolat', 'Rovnoměrné střídání víkendů'],
        };
      case '2-2-5-5':
        return {
          fatherDays: 14,
          motherDays: 14,
          fatherPercent: 50,
          motherPercent: 50,
          ageSuitability: '4 – 15 let (předškoláci a 1. stupeň ZŠ)',
          handoversPerMonth: 8,
          description: 'Pevné dny v týdnu: Pondělí a úterý vždy u jednoho rodiče, středa a čtvrtek vždy u druhého rodiče, víkendy (pátek až neděle) se střídají.',
          advantages: ['Předvídatelný týdenní rytmus pro kroužky a práci', 'Rodič má vždy stejné dny v týdnu pro své aktivity', 'Snadné plánování dlouhodobých zájmů dítěte'],
        };
      case 'extended':
        return {
          fatherDays: 10,
          motherDays: 18,
          fatherPercent: 36,
          motherPercent: 64,
          ageSuitability: 'Při větší vzdálenosti bydlišť nebo směnném provozu',
          handoversPerMonth: 4,
          description: 'Rozšířený styk zahrnující prodloužené víkendy (čtvrtek odpoledne až pondělí ráno) plus jedno odpoledne či přespání uprostřed týdne.',
          advantages: ['Umožňuje aktivní účast na školním životě dítěte', 'Vhodné při větší vzdálenosti bydlišť rodičů', 'Zachovává silnou vazbu na oba rodiče'],
        };
    }
  };

  const currentStats = getModelStats();

  const checklistItems = [
    { id: 'check_1', text: 'Vím, kdy dítě naposledy jedlo a pilo.' },
    { id: 'check_2', text: 'Vím, kdy dítě naposledy spalo a jaký mělo denní rytmus.' },
    { id: 'check_3', text: 'Mám přesné informace o případně užívaných lécích a dávkování.' },
    { id: 'check_4', text: 'Mám sbalené potřebné věci (oblečení, hračka, zdravotní průkaz, škola).' },
    { id: 'check_5', text: 'Předání proběhlo klidně a bez řešení konfliktů před dítětem.' },
    { id: 'check_6', text: 'Důležité zdravotní a organizační informace jsem předal/a druhému rodiči.' },
  ];

  return {
    currentUser,
    selectedModel,
    setSelectedModel,
    checklist,
    toggleCheckitem,
    navigateTo,
    handleCtaClick,
    handlePrint,
    scrollToSection,
    currentStats,
    checklistItems,
  };
}
