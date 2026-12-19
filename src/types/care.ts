import type { CaseChild } from './userCase';

// ------------------------------------------------------
// CARE & PARENTING HUB TYPES
// ------------------------------------------------------

export type CarePlanStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED' | 'PROPOSED';
export type CarePlanType = 'CURRENT' | 'PROPOSED' | 'SIMULATION';
export type CarePlanSource = 'MANUAL' | 'JUDGMENT_IMPORT' | 'SIMULATION_TEMPLATE';
export type CareLocationType = 'PARENT_A_HOME' | 'PARENT_B_HOME' | 'SCHOOL' | 'KINDERGARTEN' | 'NEUTRAL' | 'CUSTOM' | string;
export type AssignedParentType = 'PARENT_A' | 'PARENT_B';

export interface ChildAgeDetail {
  childId?: string;
  name?: string;
  dateOfBirth?: string;
  years: number;
  months: number;
  days: number;
  totalDays: number;
  ageBracket: '0_1' | '1_3' | '3_6' | '6_11' | '11_15' | '15_18' | '18_21' | '21_26' | '26_PLUS' | string;
  isAdult: boolean;
  ageFormatted: string;
  exactAgeString?: string;
  developmentalBracket?: string;
  notes?: string;
}

export interface CareLocation {
  id?: string;
  carePlanId?: string;
  planId?: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  type: CareLocationType;
  isDefault?: boolean;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CareDay {
  id?: string;
  carePlanId?: string;
  date: string; // ISO date YYYY-MM-DD
  dayOfWeek: number; // 0 = Sunday, 1 = Monday, ...
  assignedParent: AssignedParentType | string;
  isOvernight: boolean;
  overnightParent?: AssignedParentType | string;
  schoolParent?: string;
  isHandover: boolean;
  handoverTime?: string;
  handoverLocationId?: string;
  handoverLocation?: CareLocation;
  locationName?: string;
  travelDistanceKm?: number;
  travelDurationMin?: number;
  isHoliday?: boolean;
  holidayName?: string;
  notes?: string;
}

export interface CareHolidayRule {
  id?: string;
  carePlanId?: string;
  holidayType: 'SUMMER' | 'SPRING' | 'EASTER' | 'AUTUMN' | 'WINTER_CHRISTMAS' | 'STATE_HOLIDAYS' | 'CHRISTMAS' | 'NEW_YEAR' | 'CUSTOM' | string;
  name: string;
  startDate?: string;
  endDate?: string;
  daysCount?: number;
  allocationModel?: 'ALTERNATING_YEARS' | 'SPLIT_HALF' | 'ALWAYS_PARENT_A' | 'ALWAYS_PARENT_B' | 'CUSTOM' | string;
  rulePattern?: 'ALTERNATING_YEARS' | 'HALF_HALF' | 'BY_AGREEMENT' | 'SPECIFIC_DATES' | string;
  evenYearParent?: AssignedParentType | string;
  oddYearParent?: AssignedParentType | string;
  notes?: string;
}

export interface CareMetrics {
  totalDays: number;
  daysA: number;
  daysB: number;
  totalNights: number;
  nightsA: number;
  nightsB: number;
  nightsPercentA: number;
  nightsPercentB: number;
  estimatedTimePercentA?: number | null;
  estimatedTimePercentB?: number | null;
  timeEstimateCalculable: boolean;
  timeEstimateNote?: string;
  totalHandovers: number;
  handoversPerWeek: number;
  totalDistanceKm: number;
  totalTravelMinutes: number;
  blocksCountA: number;
  blocksCountB: number;
  avgBlockLengthDaysA: number;
  avgBlockLengthDaysB: number;
  maxBlockLengthDaysA: number;
  maxBlockLengthDaysB: number;
  maxSeparationDaysA: number; // Max consecutive days away from parent A
  maxSeparationDaysB: number; // Max consecutive days away from parent B
  schoolHandoversCount: number;
  weekendDaysA: number;
  weekendDaysB: number;
}

export interface CarePlanChildLink {
  id?: string;
  carePlanId?: string;
  childId: string;
  child?: CaseChild;
}

export interface CarePlan {
  id: string;
  caseId: string;
  title: string;
  description?: string;
  status: CarePlanStatus;
  type: CarePlanType;
  source: CarePlanSource;
  startDate?: string;
  endDate?: string;
  rotationPattern?: '7/7' | '2-2-3' | '3-4-4-3' | 'ALTERNATING_WEEKENDS' | 'EXTENDED_WEEKENDS' | 'CUSTOM' | string;
  rotationIntervalDays: number;
  version: number;
  isSharedWithCoParent: boolean;
  createdBy?: string;
  parentAName?: string;
  parentBName?: string;
  parentAAddress?: string;
  parentBAddress?: string;
  parentALat?: number;
  parentALng?: number;
  parentBLat?: number;
  parentBLng?: number;
  parentAPreferences?: string;
  parentBPreferences?: string;
  defaultHandoverTime?: string;
  defaultLocationName?: string;
  defaultLocationAddress?: string;
  metricsJson?: string;
  metrics?: CareMetrics;
  notes?: string;
  createdAt: string;
  updatedAt: string;

  children?: CarePlanChildLink[];
  locations?: CareLocation[];
  days?: CareDay[];
  holidayRules?: CareHolidayRule[];
}

export interface CareSimulationVariant {
  id: string;
  name: string;
  pattern: string;
  description?: string;
  plan: CarePlan;
  metrics: CareMetrics;
}

export interface CareSimulationComparison {
  id: string;
  caseId: string;
  title: string;
  variantsJson: string;
  variants?: CareSimulationVariant[];
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CaseTimelineItem {
  id: string;
  type: 'EVENT' | 'DEADLINE' | 'DOCUMENT' | 'TASK' | 'COMMUNICATION' | 'NOTE';
  date: string;
  title: string;
  description?: string;
  category?: string;
  badge?: string;
  status?: string;
  priority?: string;
  meta?: any;
}


export interface UserChild {
  id: string;
  userId: string;
  name: string;
  firstName?: string;
  lastName?: string;
  birthDate?: string;
  isStudying?: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserCalendarEvent {
  id: string;
  userId: string;
  title: string;
  eventDate: string;
  category: 'court' | 'handover' | 'ospod' | 'meeting' | 'other' | string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserNote {
  id: string;
  userId: string;
  title: string;
  content: string;
  category?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserDocument {
  id: string;
  userId: string;
  name: string;
  fileUrl?: string;
  fileType: string;
  size: number;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface TextItem {
  id: string;
  key: string;
  category: string;
  valueCzech: string;
  valueEnglish?: string;
  description?: string;
  active: boolean;
  updatedBy?: string;
  updatedAt: string;
}

export interface ThemeVariable {
  id: string;
  themeId?: string;
  key: string;
  value: string;
  label: string;
  category: string;
  updatedAt?: string;
}

export interface Theme {
  id: string;
  key: string;
  name: string;
  description?: string;
  isDefault: boolean;
  active: boolean;
  context: 'PUBLIC' | 'PRIVATE' | 'ADMIN' | 'GLOBAL' | string;
  variables: ThemeVariable[];
  updatedAt: string;
}

export interface ThemeSetting {
  id: string;
  key: string;
  value: string;
  label: string;
  category: string;
  updatedAt: string;
}

export interface Module {
  id: string;
  key: string;
  name: string;
  description?: string;
  version: string;
  enabled: boolean;
  public: boolean;
  config: string; // JSON string
  configuration?: Record<string, any>;
  icon?: string;
  createdAt?: string;
  updatedAt: string;
}

export interface ModuleMetadata {
  id?: string;
  key: string;
  name: string;
  description: string;
  version: string;
  isPublic: boolean;
  icon?: string;
  category?: string;
}

export interface ModulePermissionDef {
  key: string;
  name: string;
  description?: string;
}

export interface ModuleRouteDef {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  handlerName: string;
  public?: boolean;
  permissionRequired?: string;
}

export interface ModuleContract<TConfig = Record<string, any>> {
  metadata: ModuleMetadata;
  permissions: ModulePermissionDef[];
  defaultConfig: TConfig;
  routes?: ModuleRouteDef[];
  adminComponentKey?: string;
  publicComponentKey?: string;
  onEnable?: () => Promise<void> | void;
  onDisable?: () => Promise<void> | void;
  onConfigChange?: (newConfig: TConfig) => Promise<void> | void;
}

export interface PageSection {
  id: string;
  pageId: string;
  sectionKey: 'hero' | 'text' | 'image' | 'cards' | 'faq' | 'cta' | string;
  title?: string;
  content?: string;
  order: number;
  config?: string; // JSON config string
  createdAt?: string;
  updatedAt?: string;
}

export interface Page {
  id: string;
  slug: string;
  title: string;
  content: string;
  published: boolean;
  seoTitle?: string;
  seoDescription?: string;
  sections?: PageSection[];
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  description?: string;
  type: 'article' | 'faq' | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  published: boolean;
  category: string;
  categoryId?: string;
  authorId?: string;
  authorName?: string;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  category: string;
  categoryId?: string;
  order: number;
  published: boolean;
}

export interface NavItem {
  id: string;
  labelKey: string;
  url: string;
  order: number;
  target: string;
  isExternal: boolean;
  parentId?: string;
  visibility?: 'public' | 'user' | 'team' | 'admin';
  requiredRoles?: string[];
  requiredPermissions?: string[];
}

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  type: string;
  mimeType?: string;
  size: number;
  alt?: string;
  scanStatus?: 'CLEAN' | 'PENDING' | 'INFECTED' | 'NOT_SCANNED' | 'REJECTED';
  storageProvider?: 'MinIO' | 'Local' | 'S3';
  createdAt: string;
}

export type ComplianceDocType = 'TERMS' | 'PRIVACY' | 'COOKIES' | 'LEGAL' | 'VOLUNTEER_CODE' | 'AI_STATEMENT';

export type LegalDocStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface LegalDocumentVersion {
  id: string;
  documentId: string;
  version: string;
  content: string;
  status: LegalDocStatus;
  effectiveDate: string;
  author?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LegalDocument {
  id: string;
  key: string;
  title: string;
  type: ComplianceDocType | string;
  description?: string;
  versions?: LegalDocumentVersion[];
  currentVersion?: LegalDocumentVersion;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceDoc {
  id: string;
  key: string;
  title: string;
  content: string;
  version: string;
  effectiveDate: string;
  updatedAt: string;
  status?: LegalDocStatus;
  type?: string;
  description?: string;
  author?: string;
  versions?: LegalDocumentVersion[];
}

export interface UserConsent {
  id: string;
  userId: string;
  userEmail?: string;
  docKey: string;
  docVersion: string;
  versionId?: string;
  status?: 'ACCEPTED' | 'REVOKED';
  ipAddress?: string;
  consentedAt: string;
}

export interface ConsentRecord {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  docKey: string;
  docVersion: string;
  versionId?: string;
  status: 'ACCEPTED' | 'REVOKED';
  ipAddress?: string;
  consentedAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  userEmail?: string;
  action: string;
  module: string;
  details: string;
  ipAddress?: string;
  createdAt: string;
}

export type AuditCategoryType =
  | 'SECURITY'
  | 'REGISTRY'
  | 'CONTENT'
  | 'CMS'
  | 'ARCHITECTURE'
  | 'DATA'
  | 'QA'
  | 'PERFORMANCE'
  | 'LEGAL'
  | 'RESEARCH'
  | 'OTHER';

export type AuditStatusType = 'PASS' | 'WARNING' | 'FAIL' | 'INFO' | 'UNKNOWN';

export interface AuditShareItem {
  id: string;
  auditId: string;
  tokenHash: string;
  rawToken?: string;
  shareUrl?: string;
  accessMode: 'SHARED_LINK' | 'ADMIN_ONLY' | 'PUBLIC' | string;
  createdBy?: string;
  expiresAt?: string | null;
  revokedAt?: string | null;
  createdAt: string;
}

export interface AuditDocumentItem {
  id: string;
  sourcePath: string;
  title: string;
  category: AuditCategoryType | string;
  status: AuditStatusType | string;
  summary?: string;
  auditDate?: string;
  author?: string;
  sourceSha?: string;
  commitSha?: string;
  branch?: string;
  sourceUrl?: string;
  content?: string;
  discoveredAt: string;
  lastSyncedAt: string;
  createdAt: string;
  updatedAt: string;
  shares?: AuditShareItem[];
}

export interface AuditCenterStats {
  total: number;
  passCount: number;
  warningCount: number;
  failCount: number;
  unknownCount: number;
  lastSyncedAt?: string;
}

export interface Setting {
  id: string;
  key: string;
  value: string;
  category: string;
  updatedAt: string;
}

export type StudyStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface StateStatistic {
  id: string;
  category: string;
  title: string;
  description?: string | null;
  value: string;
  unit?: string | null;
  period: string;
  source: string;
  chartData?: any;
  createdAt: string | Date;
}

export interface CourtCase {
  id: string;
  fileNumber: string;
  court: string;
  title: string;
  summary: string;
  legalRatio: string;
  tags: string[];
  fullTextUrl?: string | null;
  publishedAt: string | Date;
  createdAt: string | Date;
}

export interface Study {
  id: string;
  slug: string;
  title: string;
  originalTitle?: string;
  authors: string;
  publicationYear?: number;
  publisher?: string;
  doi?: string;
  sourceUrl?: string;
  abstract?: string;
  summary?: string;
  methodology?: string;
  findings?: string;
  limitations?: string;
  relevance?: string;
  keywords?: string;
  evidenceLevel?: string;
  evidenceDirection?: string;
  causality?: string;
  sourceType?: string;
  category: string;
  status: StudyStatus;
  featured: boolean;
  pdfUrl?: string;
  pdfMediaId?: string;
  pdfSize?: number;
  s3Bucket?: string;
  s3ObjectKey?: string;
  storageProvider?: string;
  mimeType?: string;
  fileHash?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export enum PartnerType {
  SPONSOR = 'SPONSOR',
  PARTNER = 'PARTNER'
}

export interface Partner {
  id: string;
  name: string;
  type: PartnerType;
  description: string;
  logoUrl?: string | null;
  websiteUrl?: string | null;
  order: number;
  isActive: boolean;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface ForumPost {
  id: string;
  threadId: string;
  author: string;
  userId?: string | null;
  text?: string;
  content: string;
  createdAt: string | Date;
}

export interface ForumThread {
  id: string;
  category: string;
  title: string;
  author: string;
  userId?: string | null;
  content: string;
  createdAt: string | Date;
  updatedAt?: string | Date;
  repliesCount?: number;
  posts?: ForumPost[];
  replies?: Array<{ id?: string; author: string; createdAt: string | Date; text: string; content?: string }>;
}

export interface CustomModule {
  id: string;
  slug: string;
  title: string;
  category: string;
  icon: string;
  showInMenu: boolean;
  isActive: boolean;
  contentJson: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

