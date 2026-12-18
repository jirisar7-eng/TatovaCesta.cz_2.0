export const CZECH_REGIONS = [
  'Všechny kraje',
  'Hlavní město Praha',
  'Středočeský kraj',
  'Jihočeský kraj',
  'Plzeňský kraj',
  'Karlovarský kraj',
  'Ústecký kraj',
  'Liberecký kraj',
  'Královéhradecký kraj',
  'Pardubický kraj',
  'Kraj Vysočina',
  'Jihomoravský kraj',
  'Olomoucký kraj',
  'Zlínský kraj',
  'Moravskoslezský kraj',
];

export const formatFieldKey = (key: string): string => {
  const map: Record<string, string> = {
    officialWebsite: 'Úřední web',
    officialPhone: 'Oficiální telefon',
    officialEmail: 'Oficiální e-mail',
    openingHours: 'Úřední hodiny',
    appointmentRequired: 'Nutnost objednání předem',
    bookingUrl: 'Odkaz na objednání / rezervaci',
    accessibility: 'Bezbariérovost',
    dataBoxId: 'ID datové schránky',
    submissionMethods: 'Způsoby podání',
  };
  return map[key] || key;
};

export const formatSourceLevel = (level: string) => {
  switch (level) {
    case 'P0':
      return {
        code: 'P0',
        title: 'P0 – Oficiální doména subjektu dle klasifikace věrohodnosti zdrojů',
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      };
    case 'P1':
      return {
        code: 'P1',
        title: 'P1 – Ústřední registr nebo nadřízený státní orgán (např. justice.cz, ARES)',
        bg: 'bg-blue-50 text-blue-800 border-blue-300',
      };
    case 'P2':
      return {
        code: 'P2',
        title: 'P2 – Důvěryhodný veřejný zdroj s redakční kontrolou',
        bg: 'bg-indigo-50 text-indigo-800 border-indigo-300',
      };
    case 'P3':
      return {
        code: 'P3',
        title: 'P3 – Uživatelský podnět vyžadující manuální ověření',
        bg: 'bg-amber-50 text-amber-800 border-amber-300',
      };
    default:
      return {
        code: level || 'N/A',
        title: 'Zdroj dle klasifikace věrohodnosti',
        bg: 'bg-slate-50 text-slate-800 border-slate-300',
      };
  }
};

export const formatExtractionMethod = (method: string): string => {
  switch (method) {
    case 'MANUAL_ENTRY':
      return 'Manuální zadání moderátorem/správcem';
    case 'SCRAPED':
      return 'Strukturovaná extrakce z webu';
    case 'API':
      return 'Automatický import z úředního registru (API)';
    default:
      return method || 'Nespecifikováno';
  }
};
