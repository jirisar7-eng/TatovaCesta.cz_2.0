// Fasáda po modularizaci (vlna P): implementace v judgmentParser/, veřejné API beze změny.
import { DeterministicJudgmentParserPart4 } from './judgmentParser/judgmentParserPart4';
export type { ParseMatch } from './judgmentParser/judgmentParserCore';
import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from './judgmentParserService';
import { extractParticipantsImpl, extractChildImpl, extractCustodyTypeImpl, extractScheduleTypeImpl } from './judgmentParserExtract';

export class DeterministicJudgmentParser extends DeterministicJudgmentParserPart4 {}
