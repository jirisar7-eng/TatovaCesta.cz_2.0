-- QA běh bez dokončení nemá skóre ani verdikt. Dřívější výchozí
-- hodnoty (100 / PRODUCTION READY / main-HEAD) byly falešné důkazy.
ALTER TABLE "QARun" ALTER COLUMN "commitSha" DROP DEFAULT;
ALTER TABLE "QARun" ALTER COLUMN "branch" DROP DEFAULT;
ALTER TABLE "QARun" ALTER COLUMN "environment" DROP DEFAULT;
ALTER TABLE "QARun" ALTER COLUMN "functionalScore" DROP DEFAULT;
ALTER TABLE "QARun" ALTER COLUMN "functionalScore" DROP NOT NULL;
ALTER TABLE "QARun" ALTER COLUMN "securityScore" DROP DEFAULT;
ALTER TABLE "QARun" ALTER COLUMN "securityScore" DROP NOT NULL;
ALTER TABLE "QARun" ALTER COLUMN "apiScore" DROP DEFAULT;
ALTER TABLE "QARun" ALTER COLUMN "apiScore" DROP NOT NULL;
ALTER TABLE "QARun" ALTER COLUMN "persistenceScore" DROP DEFAULT;
ALTER TABLE "QARun" ALTER COLUMN "persistenceScore" DROP NOT NULL;
ALTER TABLE "QARun" ALTER COLUMN "e2eScore" DROP DEFAULT;
ALTER TABLE "QARun" ALTER COLUMN "e2eScore" DROP NOT NULL;
ALTER TABLE "QARun" ALTER COLUMN "overallScore" DROP DEFAULT;
ALTER TABLE "QARun" ALTER COLUMN "overallScore" DROP NOT NULL;
ALTER TABLE "QARun" ALTER COLUMN "verdict" DROP DEFAULT;

UPDATE "QARun"
SET "functionalScore" = NULL,
    "securityScore" = NULL,
    "apiScore" = NULL,
    "persistenceScore" = NULL,
    "e2eScore" = NULL,
    "overallScore" = NULL,
    "verdict" = NULL
WHERE "status" <> 'COMPLETED';
