# Katalog status polí — noční směna 19./20. 12. 2026

Celkem status String polí: 34. Hromadná migrace se nedělá; převod selektivně po ověření reálných hodnot v kopii DB.

- LegalDocumentVersion (řádek 482): `status        String        @default("PUBLISHED") // "DRAFT", "PUBLISHED", "ARCHIVED"`
- Consent (řádek 504): `status      String                @default("ACCEPTED") // "ACCEPTED", "REVOKED"`
- AuditDocument (řádek 554): `status           String            @default("UNKNOWN")`
- UserCase (řádek 601): `status     String   @default("active") // "active", "pending", "closed"`
- Study (řádek 693): `status            String   @default("DRAFT") // "DRAFT", "PUBLISHED", "ARCHIVED"`
- GdprDeletionRequest (řádek 987): `status      String    @default("PENDING") // PENDING, PROCESSING, COMPLETED, REJECTED`
- Pracovnik (řádek 1216): `status      String   @default("APPROVED")`
- Review (řádek 1237): `status            String     @default("PENDING") // PENDING, APPROVED, REJECTED`
- Case (řádek 1280): `status          String   @default("ACTIVE")`
- CaseSubmissionDraft (řádek 1315): `status           String   @default("DRAFT") // "DRAFT", "FINAL", "ARCHIVED"`
- CaseTask (řádek 1444): `status      String    @default("TODO")`
- CoParentHandover (řádek 1643): `status            String        @default("SCHEDULED") // "SCHEDULED", "COMPLETED", "DISPUTED"`
- CoParentAgreement (řádek 1673): `status       String         @default("PROPOSED") // "PROPOSED", "ACCEPTED", "REJECTED", "SUPERSEDED"`
- CoParentExpense (řádek 1697): `status     String        @default("PENDING") // "PENDING", "APPROVED", "REJECTED"`
- CoParentRequest (řádek 1741): `status      String        @default("PENDING") // "PENDING", "APPROVED", "REJECTED"`
- CoParentInvite (řádek 1785): `status    String         @default("PENDING") // "PENDING", "ACCEPTED", "EXPIRED", "REVOKED"`
- QAEndpoint (řádek 2022): `status     String`
- QARun (řádek 2030): `status        String // RUNNING, COMPLETED, FAILED`
- QARegistryItem (řádek 2076): `status         String    @default("DISCOVERED") // VERIFIED, CHANGED, INVALIDATED, FAILED, SKIPPED, DISCOVERED`
- SupportTicket (řádek 2133): `status             String                 @default("open") // open, in_progress, resolved, closed`
- WikiTerm (řádek 2194): `status         String   @default("PUBLISHED")`
- LegalGuide (řádek 2218): `status         String              @default("PUBLISHED")`
- AcademyVideo (řádek 2275): `status         String   @default("PUBLISHED") // 'DRAFT', 'PUBLISHED', 'ARCHIVED'`
- Quiz (řádek 2299): `status               String         @default("PUBLISHED") // 'DRAFT', 'PUBLISHED', 'ARCHIVED'`
- MementoCase (řádek 2340): `status         String   @default("PUBLISHED") // 'DRAFT', 'PUBLISHED', 'ARCHIVED'`
- Judgment (řádek 2371): `status             String        @default("CONFIRMED") // DRAFT, CONFIRMED, SUPERSEDED, ARCHIVED`
- FinancialObligation (řádek 2465): `status         String            @default("ACTIVE") // ACTIVE, PAID, DISPUTED, SUPERSEDED`
- ControlPlaneAction (řádek 3098): `status  String`
- AuditFinding (řádek 3140): `status               String`
- AiModel (řádek 3205): `status          String                 @default("ACTIVE")`
- OrionApproval (řádek 3269): `status       String`
- SofieChatQuestion (řádek 3305): `status        String    @default("QUEUED")`
- IdentityLink (řádek 3432): `status String @default("CANDIDATE")`
- AiRun (řádek 3479): `status String @default("QUEUED")`
