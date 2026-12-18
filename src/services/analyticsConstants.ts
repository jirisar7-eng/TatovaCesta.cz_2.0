export const FEATURE_LABELS: Record<string, string> = {
  alimony_calculator: 'Kalkulačka výživného',
  care_simulator: 'Plánovač a simulátor péče',
  judgment_parser: 'Opatrovnický AI Parser rozsudků',
  my_case_dossier: 'Osobní spis otce',
  coparent_hub: 'CoParent Hub (Komunikace)',
  studies_search: 'Knihovna vědeckých studií',
  legal_wiki: 'Právní výkladový slovník',
  court_cases_db: 'Případová judikatura',
  volunteer_agreement: 'Elektronická dohoda dobrovolníka',
  contact_form: 'Kontaktní formulář',
  quizzes: 'Tréninkové kvízy',
  videotheque: 'Videotéka a webináře',
  state_statistics: 'Státní statistiky opatrovnictví',
  generator_podani: 'Generátor právních podání a návrhů',
  consultation_booking: 'Rezervace právní konzultace',
};

// Default registered funnels configuration
export const REGISTERED_FUNNELS: {
  id: string;
  title: string;
  featureId?: string;
  defaultSteps: { stepIndex: number; stepName: string }[];
}[] = [
  {
    id: 'generator_podani',
    title: 'Generátor podání a návrhů k soudu',
    featureId: 'generator_podani',
    defaultSteps: [
      { stepIndex: 1, stepName: 'Výběr typu podání' },
      { stepIndex: 2, stepName: 'Identifikace účastníků & soudu' },
      { stepIndex: 3, stepName: 'Skutková tvrzení & odůvodnění' },
      { stepIndex: 4, stepName: 'Důkazy a návrh výroku' },
      { stepIndex: 5, stepName: 'Vygenerování a stažení' },
    ],
  },
  {
    id: 'alimony_calculator',
    title: 'Výpočet výživného (Doporučující tabulky MS ČR)',
    featureId: 'alimony_calculator',
    defaultSteps: [
      { stepIndex: 1, stepName: 'Otevření kalkulačky' },
      { stepIndex: 2, stepName: 'Zadání příjmů a počtu dětí' },
      { stepIndex: 3, stepName: 'Zadání podílu péče a nákladů' },
      { stepIndex: 4, stepName: 'Zobrazení a export výsledku' },
    ],
  },
  {
    id: 'care_simulator',
    title: 'Plánovač a simulátor střídavé péče',
    featureId: 'care_simulator',
    defaultSteps: [
      { stepIndex: 1, stepName: 'Zahájení plánování' },
      { stepIndex: 2, stepName: 'Konfigurace cyklů střídání' },
      { stepIndex: 3, stepName: 'Nastavení svátků a prázdnin' },
      { stepIndex: 4, stepName: 'Uložení / export harmonogramu' },
    ],
  },
  {
    id: 'consultation_booking',
    title: 'Rezervace online konzultace s poradcem',
    featureId: 'consultation_booking',
    defaultSteps: [
      { stepIndex: 1, stepName: 'Výběr tématu a poradce' },
      { stepIndex: 2, stepName: 'Výběr termínu' },
      { stepIndex: 3, stepName: 'Kontaktní údaje' },
      { stepIndex: 4, stepName: 'Potvrzení rezervace' },
    ],
  },
];

