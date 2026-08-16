import { mockAi } from "./mockAi";
import type { AppealDraft, CaseAnalysis, DocumentClassification, ExtractedFact, FactExtraction, SourceReference } from "./mockAi";

// Contrat fournisseur IA (couture d'abstraction).
// Le MVP est simulé : aucune API externe n'est appelée. Un futur adaptateur
// réel devra respecter cette interface côté serveur et conserver des sorties
// validées par Zod, sourcées, avec `requiresHumanReview` et des `warnings`
// explicites. On ne câble jamais un fournisseur IA directement dans un router.
export interface AiProvider {
  readonly name: string;
  classifyDocument(fileName: string, source: SourceReference): DocumentClassification;
  extractCaseFacts(facts: ExtractedFact[]): FactExtraction;
  analyzeDenial(input: { payer: string; reason: string | null; sources: SourceReference[] }): CaseAnalysis;
  identifyMissingEvidence(input: { sources: SourceReference[]; required: string[] }): CaseAnalysis;
  draftAppeal(input: { payer: string; caseReference: string; sources: SourceReference[]; approvedFacts: ExtractedFact[] }): AppealDraft;
  summarizePayerRule(rule: string, source: SourceReference): CaseAnalysis;
  generateCaseSummary(caseReference: string, sources: SourceReference[]): CaseAnalysis;
}

// mockAi satisfait structurellement AiProvider ; ce rappel compile-time échoue
// si le bouchon dérive du contrat lors du branchement d'un vrai fournisseur.
const _providerContractCheck: AiProvider = mockAi;
void _providerContractCheck;

export function createAiProvider(name: string = process.env.AI_PROVIDER ?? "mock"): AiProvider {
  if (name !== "mock") {
    console.warn(`[AI] Fournisseur « ${name} » non implémenté — repli sur le bouchon local de simulation.`);
  }
  return mockAi;
}

// Fournisseur actif du processus (mock en MVP).
export const ai: AiProvider = createAiProvider();