# Rozšíření DB – 7 výstupů podle oponentury GPT (19. 12. 2026)

HEAD před změnou `e4de61e`, produkce `ac3b447` 2.0.2, nic nenasazeno. Metoda: statická analýza `prisma/schema.prisma` a kódu; skutečné hodnoty v produkční DB NOT_VERIFIED.

## 1. Katalog 149 modelů

### Identita/RBAC/trezor/push (17)

`User`, `Passkey`, `UserProfile`, `UserDocumentData`, `Role`, `Permission`, `UserRole`, `RolePermission`, `Consent`, `UserConsentLog`, `SensitiveAccessLog`, `GdprDeletionRequest`, `CookieConsent`, `UserPreference`, `AgentToken`, `SecretVaultEntry`, `PushSubscription`

### CMS/obsah/moduly (23)

`Page`, `PageSection`, `Category`, `Article`, `FAQ`, `NavigationItem`, `Media`, `ContentString`, `Theme`, `ThemeVariable`, `Module`, `ModuleSetting`, `ModulePermission`, `SystemSetting`, `PageTemplate`, `CustomModule`, `NewsItem`, `WikiTerm`, `LegalGuide`, `LegalGuideChapter`, `AcademyVideo`, `Quiz`, `QuizQuestion`

### Právo/legislativa/státní data (12)

`LegalDocument`, `LegalDocumentVersion`, `Study`, `Law`, `LegalAct`, `LegalActSection`, `LegalActVersion`, `LegalSyncAudit`, `EsbirkaQuotaAudit`, `StateStatistic`, `CourtCase`, `MementoCase`

### Můj případ/péče/rozsudky/finance (30)

`UserCase`, `UserChild`, `UserCalendarEvent`, `UserNote`, `UserDocument`, `Case`, `CaseSubmissionDraft`, `CaseSubmissionDraftVersion`, `CaseParticipant`, `Child`, `CaseEvent`, `CaseDeadline`, `CaseTask`, `CaseNote`, `CaseDocument`, `CaseEvidence`, `CaseCommunication`, `CareArrangement`, `IncidentRecord`, `CaseFile`, `CarePlan`, `CarePlanChild`, `CareLocation`, `CareDay`, `CareHolidayRule`, `CareSimulationComparison`, `Judgment`, `JudgmentSentence`, `JudgmentLegalFact`, `FinancialObligation`

### CoParent (14)

`CoParentSpace`, `CoParentMember`, `CoParentChild`, `CoParentEvent`, `CoParentHandover`, `CoParentMessage`, `CoParentAgreement`, `CoParentExpense`, `CoParentDailyUpdate`, `CoParentItem`, `CoParentRequest`, `CoParentAuditLog`, `CoParentDocument`, `CoParentInvite`

### Registr/komunita/partneři (12)

`Partner`, `VolunteerCodexAgreement`, `VolunteerApplication`, `PollVote`, `FormSubmission`, `ForumThread`, `ForumPost`, `Subjekt`, `SubjectVerifiedProfile`, `SubjectInformationSource`, `Pracovnik`, `Review`

### Branding (12)

`BrandingVersion`, `BrandFamily`, `AppIdentity`, `BrandProfile`, `BrandAsset`, `BrandAssetVersion`, `BrandRelease`, `BrandReleaseAsset`, `DocumentBrandingProfile`, `BrandedDocumentExport`, `BrandCampaign`, `BrandCampaignTarget`

### Provoz/QA/audit/AI/Synthesis/podpora (29)

`AuditLog`, `AuditDocument`, `AuditShare`, `LegalAuditLog`, `QAProject`, `QAModule`, `QAEndpoint`, `QARun`, `QAFinding`, `QARegistryItem`, `QADependency`, `QAAICache`, `QAAIStats`, `SupportTicket`, `SupportTicketMessage`, `AnalyticsEvent`, `AnalyticsSetting`, `SynthesisTicket`, `SynthesisTicketComment`, `SynthesisTicketEvent`, `ControlPlaneAction`, `ControlPlaneEvent`, `ControlPlaneSnapshot`, `AuditFinding`, `AiProvider`, `AiModel`, `OrionApproval`, `SofieChatQuestion`, `UserPrivateMessage`

Celkem 149 modelů, 36 enumů. Duplicity ke sloučení/mapování: UserChild/Child/CoParentChild, UserCase/Case, více dokumentových modelů; 12 brandingových modelů.

## 2. Status String pole – korekce počtu

GPT uvedl 28, statický přepočet `^\s*status\s+String` dává **32**. Rozdíl je doložený níže; hodnoty jsou ze schématu (default/komentář) + nalezené v kódu, produkční DB NOT_VERIFIED.

| Model | Definice | Další hodnoty z kódu |
|---|---|---|

| LegalDocumentVersion | `status        String        @default("PUBLISHED") // "DRAFT", "PUBLISHED", "ARCHIVED"` | — |

| Consent | `status      String                @default("ACCEPTED") // "ACCEPTED", "REVOKED"` | — |

| AuditDocument | `status           String            @default("UNKNOWN")` | — |

| UserCase | `status     String   @default("active") // "active", "pending", "closed"` | — |

| Study | `status            String   @default("DRAFT") // "DRAFT", "PUBLISHED", "ARCHIVED"` | — |

| GdprDeletionRequest | `status      String    @default("PENDING") // PENDING, PROCESSING, COMPLETED, REJECTED` | — |

| Pracovnik | `status      String   @default("APPROVED")` | PENDING (UI ContactModerationManager) |

| Review | `status            String     @default("PENDING") // PENDING, APPROVED, REJECTED` | — |

| Case | `status          String   @default("ACTIVE")` | NOT_VERIFIED úplný výčet z kódu |

| CaseSubmissionDraft | `status           String   @default("DRAFT") // "DRAFT", "FINAL", "ARCHIVED"` | — |

| CaseTask | `status      String    @default("TODO")` | NOT_VERIFIED úplný výčet z kódu |

| CoParentHandover | `status            String        @default("SCHEDULED") // "SCHEDULED", "COMPLETED", "DISPUTED"` | — |

| CoParentAgreement | `status       String         @default("PROPOSED") // "PROPOSED", "ACCEPTED", "REJECTED", "SUPERSEDED"` | SUPERSEDED (kód judgmentSetup + UI) |

| CoParentExpense | `status     String        @default("PENDING") // "PENDING", "APPROVED", "REJECTED"` | SUPERSEDED (kód judgmentSetup) |

| CoParentRequest | `status      String        @default("PENDING") // "PENDING", "APPROVED", "REJECTED"` | — |

| CoParentInvite | `status    String         @default("PENDING") // "PENDING", "ACCEPTED", "EXPIRED", "REVOKED"` | — |

| QAEndpoint | `status     String` | NOT_VERIFIED úplný výčet z kódu |

| QARun | `status        String // RUNNING, COMPLETED, FAILED` | — |

| QARegistryItem | `status         String    @default("DISCOVERED") // VERIFIED, CHANGED, INVALIDATED, FAILED, SKIPPED, DISCOVERED` | — |

| SupportTicket | `status             String                 @default("open") // open, in_progress, resolved, closed` | — |

| WikiTerm | `status         String   @default("PUBLISHED")` | DRAFT/ARCHIVED předpoklad dle vzoru, NOT_VERIFIED |

| LegalGuide | `status         String              @default("PUBLISHED")` | DRAFT/ARCHIVED předpoklad dle vzoru, NOT_VERIFIED |

| AcademyVideo | `status         String   @default("PUBLISHED") // 'DRAFT', 'PUBLISHED', 'ARCHIVED'` | — |

| Quiz | `status               String         @default("PUBLISHED") // 'DRAFT', 'PUBLISHED', 'ARCHIVED'` | — |

| MementoCase | `status         String   @default("PUBLISHED") // 'DRAFT', 'PUBLISHED', 'ARCHIVED'` | — |

| Judgment | `status             String        @default("CONFIRMED") // DRAFT, CONFIRMED, SUPERSEDED, ARCHIVED` | — |

| FinancialObligation | `status         String            @default("ACTIVE") // ACTIVE, PAID, DISPUTED, SUPERSEDED` | — |

| ControlPlaneAction | `status  String` | NOT_VERIFIED úplný výčet z kódu |

| AuditFinding | `status               String` | OPEN, IN_PROGRESS, FIXED, VERIFIED, ACCEPTED_RISK (services/audit/types.ts) |

| AiModel | `status          String                 @default("ACTIVE")` | NOT_VERIFIED úplný výčet z kódu |

| OrionApproval | `status       String` | NOT_VERIFIED úplný výčet z kódu |

| SofieChatQuestion | `status        String    @default("QUEUED")` | QUEUED + další dle fronty (NOT_VERIFIED úplný výčet) |


## 3. Kontrola auth kódu (session/reset/ověření)
- JWT HS256, admin 2 h / ostatní 24 h (`AuthService.generateToken`), bez `jti` u access tokenu, bez serverové relace a bez revokace: ukradený token platí do expirace. `req.session` je jen odvozený objekt v middleware, ne uložená relace.
- MFA pending token: 5 min, hash v DB, atomické spotřebování – správně.
- Samoobslužný reset hesla: **není** (jen admin reset `POST /api/admin/users/:id/reset-password` + e-mail s novým heslem). Ověření e-mailu: **není** (žádné pole/route). OAuth Google/Microsoft přes sloupce v User, bez OAuthAccount.
- Návrh P0: AuthSession (hash refresh tokenu, device, revokedAt), tokenVersion na User pro okamžitou revokaci, PasswordResetToken a EmailVerificationToken jen jako SHA-256 hash s expirací a jednorázovým spotřebováním, bezpečnostní události bez PII. Implementace až s outboxem (bod 7), jinak reset e-mail nemá důkaz doručení.

## 4. Upload cesty a antivir fail-closed
- Hlavní cesty skenují před uložením a při nedostupnosti ClamAV odmítají: case dokumenty (`caseRoutes`), akademie/studie (`academyRoutes`), import rozsudku (`judgmentParserService`). ClamAvService při chybě/timeoutu/invalidní odpovědi rejectuje (fail-closed).
- Vada: DB default `scanStatus='CLEAN'` u CaseDocument a Judgment + falešné CLEAN fallbacky v CMS/agent handleru tvrdily čistotu bez skenu. Opraveno v tomto commitu: default `NOT_SCANNED`, fallbacky `NOT_SCANNED`, CLEAN jen po skutečném skenu na upload cestě. Historické řádky se nemění (nevíme, které skutečně prošly skenem) – NOT_VERIFIED, rozhodnutí o přeznačení na Jiřího/auditorovi.
- Zbývá: jednotný kontrakt souboru (StoredFile/Attachment, hash, verze, retence, zákaz stažení při NOT_SCANNED/INFECTED na všech download cestách) – download cesty v tomto commitu neauditovány úplně, NOT_VERIFIED.

## 5. Zachování znění přijaté CoParent dohody
- Před opravou: jen status SUPERSEDED u importu rozsudku, bez hashe/verze/acceptedAt; ruční dohoda jen PROPOSED, žádný update endpoint.
- Opraveno: `version`, `contentHash` (SHA-256 přesného znění), `acceptedAt`, `supersedesId`; import rozsudku hashuje a razítkuje přijetí; nový endpoint `POST /api/coparent/agreements/:id/revise` (jen rodič) vytváří nový PROPOSED řádek version+1, původní znění se nikdy nepřepisuje. Migrace zpětně hashuje existující dohody.
- Zbývá P1: přijetí revize každým členem zvlášť, podpis, exportní balíček.

## 6. Migrační návrh s rollbackem
- Tento commit: aditivní migrace `20261219_db_p0_antivir_dohody_decimal` (defaults, nové sloupce, backfill hashů a Decimal ROUND 2). Žádný sloupec se nemaže, Float zůstává.
- Decimal příprava: nové `*Decimal DECIMAL(14,2)` + měna CZK tam, kde chyběla; dual-write v kódu (výdaje, výživné z rozsudku, péče, finanční závazky). Přepnutí čtení a odstranění Float až po kontrole shody na kopii produkční DB (NOT_VERIFIED).
- Před nasazením: záloha DB + SHA-256 (hotovo 19. 12. večer, obnova ověřená), migrace na kopii, počty řádků a vzorky, CI nad přesným SHA, schválení Jiřího.
- Rollback: aditivní sloupce lze nechat (starý kód je ignoruje); návrat kódu na předchozí SHA bez DB zásahu. Úplný rollback DB jen obnovou zálohy do nové DB a přepnutím, nikdy mazáním sloupců v produkci bez schválení.

## 7. Návrh outboxu/workeru pro kritické e-maily
- Model `EmailOutbox`: id, dedupeKey unique, typ (INVITE, PASSWORD_RESET, EMAIL_VERIFY, WELCOME), příjemce hash + šifrovaná adresa nebo odkaz na uživatele, šablona+verze, payload bez tajemství v plain textu (reset token jen hash v token tabulce, do e-mailu se skládá při odeslání z jednorázového tajemství v paměti – alternativně krátká expirace a šifrovaný payload), status PENDING/SENDING/SENT/FAILED/DEAD, attempts, nextAttemptAt, lastError bez PII, createdAt/sentAt.
- Zápis outboxu ve stejné DB transakci jako událost (pozvánka/reset), worker claim přes `FOR UPDATE SKIP LOCKED`, exponenciální backoff, max pokusů, idempotence přes dedupeKey, jeden worker stačí (bez Redisu dle oponentury GPT).
- Důkaz doručení = SENT + SMTP odpověď; pravdivé emailSent v UI až podle outboxu, ne podle pokusu.
- Implementace NOT_VERIFIED/neprovedena v tomto commitu: vyžaduje rozhodnutí o šifrování payloadu a SMTP test.
