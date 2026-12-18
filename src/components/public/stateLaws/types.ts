export interface Section {
  id: string;
  sectionNumber: string;
  sectionOrder: number;
  title: string | null;
  content: string;
  isKeySection?: boolean;
  practicalNote?: string | null;
  courtRelevance?: string | null;
}

export interface Version {
  id: string;
  versionNumber: string;
  effectiveFrom: string | Date;
  effectiveTo: string | Date | null;
  promulgationDate?: string | Date | null;
  contentSnapshot?: any;
  contentHash?: string;
  changeSummary?: string | null;
  sourceNote?: string | null;
  createdAt?: string | Date;
  isValidAtDate?: boolean;
  isCurrent?: boolean;
  validityStatus?: 'CURRENT' | 'PAST' | 'FUTURE';
}

export interface LegalAct {
  id: string;
  actCode: string;
  actNumber: number;
  actYear: number;
  collection: string;
  title: string;
  shortTitle: string | null;
  actType: string;
  category: string;
  status: string;
  source: string;
  sourceUri: string | null;
  passedDate: string | Date | null;
  promulgationDate: string | Date | null;
  effectiveFrom: string | Date | null;
  effectiveTo: string | Date | null;
  lastAmendedDate: string | Date | null;
  lastSyncedAt: string | Date | null;
  lastVerifiedAt: string | Date | null;
  contentHash?: string;
  sectionsCount?: number;
  versionsCount?: number;
  validityStatus?: 'CURRENT' | 'PAST' | 'FUTURE';
  sections?: Section[];
  versions?: Version[];
}

export interface LegislativeBill {
  id?: string;
  billNumber: string;
  title: string;
  status: string;
  proposedBy: string;
  submittedAt: string;
  summary: string;
  relatedActCode?: string;
  actCodeAffected?: string;
  lifeSituation?: string;
  sourceUrl?: string;
  sourceUri?: string;
}

export interface StateAdminResult<T> {
  success: boolean;
  source: string;
  fetchedAt: string;
  recordsCount: number;
  data: T;
  error?: string;
}

export type WordingMode = 'current' | 'date' | 'history';

export interface DateWordingResult {
  version: Version | null;
  sections: Section[];
  validity: 'CURRENT' | 'PAST' | 'FUTURE';
  requestedDate: string;
}
