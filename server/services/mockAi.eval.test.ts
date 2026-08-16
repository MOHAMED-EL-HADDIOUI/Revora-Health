import { describe, expect, it } from "vitest";
import { MOCK_AI_MODEL, MOCK_AI_PROMPT_VERSIONS, type MockAiPromptId } from "../../shared/aiPromptRegistry";
import { mockAi } from "./mockAi";
import type { AiProvider } from "./aiProvider";

const source = { documentId: "doc-1", page: 1, label: "Lettre de refus" };
const facts = [{ label: "Numéro de dossier", value: "RV-1048", source }];
const analysisInput = { payer: "Northstar", reason: "Documentation insuffisante", sources: [source] };
const missingInput = { sources: [source], required: ["Compte rendu clinique"] };
const draftInput = { payer: "Northstar", caseReference: "RV-1048", sources: [source], approvedFacts: facts };

// Les 7 méthodes du contrat AiProvider, invoquées deux fois avec la même entrée
// pour vérifier le déterminisme et l'estampillage de provenance.
const operations: Record<MockAiPromptId, (provider: AiProvider) => unknown> = {
  classifyDocument: provider => provider.classifyDocument("denial-letter.pdf", source),
  extractCaseFacts: provider => provider.extractCaseFacts(facts),
  analyzeDenial: provider => provider.analyzeDenial(analysisInput),
  identifyMissingEvidence: provider => provider.identifyMissingEvidence(missingInput),
  draftAppeal: provider => provider.draftAppeal(draftInput),
  summarizePayerRule: provider => provider.summarizePayerRule("Politique de démonstration", source),
  generateCaseSummary: provider => provider.generateCaseSummary("RV-1048", [source]),
};

describe("mockAi : registre de versions et déterminisme", () => {
  it("couvre exactement les 7 méthodes du contrat AiProvider", () => {
    const registryKeys = Object.keys(MOCK_AI_PROMPT_VERSIONS).sort();
    const providerKeys = (Object.keys(operations) as MockAiPromptId[]).sort();
    expect(registryKeys).toEqual(providerKeys);
    expect(registryKeys).toHaveLength(7);
  });

  it.each(Object.entries(operations))("l'opération %s est déterministe et estampillée selon le registre", (operationId, run) => {
    const first = run(mockAi) as { generatedByModel?: string; promptVersion?: string };
    const second = run(mockAi);

    // Déterminisme : deux appels identiques produisent une sortie identique.
    expect(second).toEqual(first);
    // Provenance : modèle et version de prompt proviennent du registre partagé.
    expect(first.generatedByModel).toBe(MOCK_AI_MODEL);
    expect(first.promptVersion).toBe(MOCK_AI_PROMPT_VERSIONS[operationId as MockAiPromptId]);
  });
});
