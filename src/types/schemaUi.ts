import type { StudyStatus } from './care';

// Schema-Driven UI Component specifications
export type SchemaComponentType =
  | 'hero'
  | 'grid'
  | 'cards'
  | 'accordion'
  | 'faq'
  | 'callout'
  | 'alert'
  | 'text'
  | 'stats'
  | 'form'
  | 'cta'
  | 'links';

export interface SchemaComponentItem {
  id?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  content?: string;
  icon?: string;
  link?: string;
  linkText?: string;
  badge?: string;
  badgeColor?: 'blue' | 'rose' | 'amber' | 'emerald' | 'indigo' | 'slate';
  value?: string;
  label?: string;
  question?: string;
  answer?: string;
  [key: string]: any;
}

export interface SchemaComponent {
  id?: string;
  type: SchemaComponentType;
  title?: string;
  subtitle?: string;
  badge?: string;
  badgeColor?: string;
  description?: string;
  columns?: 1 | 2 | 3 | 4;
  variant?: 'info' | 'warning' | 'success' | 'danger' | 'primary' | 'secondary';
  buttonText?: string;
  buttonLink?: string;
  items?: SchemaComponentItem[];
  fields?: Array<{
    name: string;
    label: string;
    type: 'text' | 'email' | 'tel' | 'textarea' | 'select';
    placeholder?: string;
    options?: string[];
    required?: boolean;
  }>;
  submitLabel?: string;
  submitMessage?: string;
  [key: string]: any;
}

export interface SchemaDrivenContent {
  version?: string;
  title?: string;
  description?: string;
  theme?: 'light' | 'dark' | 'brand';
  sections?: SchemaComponent[];
}

export type EntityType =
  | 'SOUD' | 'OSPOD' | 'ZNALEC' | 'ADVOKAT' | 'PORADNA_CHARITA' | 'POLICIE'
  | 'STATNI_ZASTUPITELSTVI' | 'STATNI_INSTITUCE' | 'INTERVENCNI_CENTRUM'
  | 'KRIZOVE_CENTRUM' | 'AZYLOVY_DUM' | 'PEDAGOGICKO_PSYCHOLOGICKA_PORADNA'
  | 'STREDISKO_VYCHOVNE_PECE' | 'DETSKY_DOMOV' | 'SOCIALNE_AKTIVIZACNI_SLUZBA'
  | 'PROBACNI_STREDISKO' | 'MEDIATOR';

export interface Pracovnik {
  id: string;
  jmeno: string;
  pozice?: string | null;
  telefon?: string | null;
  email?: string | null;
  kancelar?: string | null;
  sourceUrl?: string | null;
  sourceCheckedAt?: string | Date | null;
  subjektId: string;
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  createdById?: string | null;
  createdAt?: string | Date;
  subjektName?: string;
  reviews?: Review[];
}

export interface Review {
  id: string;
  subjektId: string;
  pracovnikId?: string | null;
  userId?: string | null;
  rating: number; // 1-5 overall
  supportSharedCare: number; // 1-5
  professionalism: number; // 1-5
  speedAndDeadlines: number; // 1-5
  objektivita?: number | null;
  komunikace?: number | null;
  rychlost?: number | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  comment: string;
  isAnonymous: boolean;
  createdAt: string | Date;
  pracovnikName?: string;
}

export interface Subjekt {
  id: string;
  type: EntityType;
  name: string;
  titleBefore?: string | null;
  position?: string | null;
  institution?: string | null;
  city: string;
  lat?: number;
  lng?: number;
  region: string;
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  sourceUrl?: string | null;
  sourceCheckedAt?: string | Date | null;
  avgRating: number;
  reviewCount: number;
  isVerified: boolean;
  status?: 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'ARCHIVED';
  createdById?: string | null;
  verifiedById?: string | null;
  verifiedAt?: string | Date | null;
  rejectedById?: string | null;
  rejectedAt?: string | Date | null;
  rejectionReason?: string | null;
  createdAt?: string | Date;
  reviews?: Review[];
  pracovnici?: Pracovnik[];
  verifiedProfile?: any | null;
  pendingSourcesCount?: number;
}

export type WikiCategory = 'pravo' | 'ospod' | 'soud' | 'finance' | 'psychologie' | 'ostatni';

export interface WikiTerm {
  id: string;
  slug: string;
  term: string;
  firstLetter: string;
  category: string;
  categoryLabel: string;
  citation?: string;
  definition: string;
  practicalTips: string[];
  relatedTerms?: string[];
  order?: number;
  status: StudyStatus;
  seoTitle?: string;
  seoDescription?: string;
  sources?: string[];
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LegalGuideChapter {
  id: string;
  title: string;
  content: string;
  order: number;
  icon?: string;
  type?: 'info' | 'warning' | 'success' | 'checklist' | 'steps' | 'faq' | string;
  checklistItems?: { id: string; label: string }[];
  faqItems?: { question: string; answer: string }[];
}

export interface LegalGuide {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  excerpt: string;
  category: string;
  categoryLabel: string;
  order: number;
  status: StudyStatus;
  badgeText?: string;
  badgeBg?: string;
  disclaimer?: string;
  sources: string[];
  chapters: LegalGuideChapter[];
  checklist?: { id: string; label: string }[];
  faqs?: { question: string; answer: string }[];
  seoTitle?: string;
  seoDescription?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

