import { UserCase, UserChild, UserCalendarEvent, UserNote, UserDocument } from '../../types';

export const defaultUserCases: UserCase[] = [
  {
    id: 'case-1',
    userId: 'usr-user',
    title: 'Úprava péče a výživného pro nezletilou dceru',
    caseNumber: '12 Nc 305/2025',
    courtName: 'Okresní soud v Olomouci',
    status: 'active',
    notes: 'Návrh na střídavou péči podán. Čekáme na vyjádření OSPOD.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const defaultUserChildren: UserChild[] = [
  {
    id: 'child-1',
    userId: 'usr-user',
    name: 'Aneta Svobodová',
    birthDate: '2018-05-14',
    notes: 'Navštěvuje 2. třídu ZŠ, zájmy: výtvarný kroužek, plavání.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const defaultUserEvents: UserCalendarEvent[] = [
  {
    id: 'evt-1',
    userId: 'usr-user',
    title: 'Předání dítěte na víkend',
    eventDate: '2026-08-14T16:00',
    category: 'handover',
    description: 'Předání před domem matky v 16:00 dle platné předběžné dohody.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'evt-2',
    userId: 'usr-user',
    title: 'Přípravné jednání na OSPOD',
    eventDate: '2026-08-20T09:00',
    category: 'ospod',
    description: 'Konzultace s opatrovnickou pracovnicí Mgr. Novotnou.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const defaultUserNotes: UserNote[] = [
  {
    id: 'note-1',
    userId: 'usr-user',
    title: 'Poznámky z posledního předávání',
    content: 'Předání proběhlo bez komplikací. Dítě předáno s kompletní výbavou do školy.',
    category: 'handover',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const defaultUserDocuments: UserDocument[] = [
  {
    id: 'doc-1',
    userId: 'usr-user',
    name: 'Navrh_na_stridavou_pecu_Svoboda.pdf',
    fileUrl: '/documents/navrh_stridava_pec.pdf',
    fileType: 'pdf',
    size: 345000,
    category: 'court_filing',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'doc-2',
    userId: 'usr-user',
    name: 'Zprava_OSPOD_Olomouc_2026.pdf',
    fileUrl: '/documents/zprava_ospod.pdf',
    fileType: 'pdf',
    size: 512000,
    category: 'ospod_report',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];
