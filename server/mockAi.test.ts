import { describe, expect, it } from "vitest";
import { appealDraftSchema, caseAnalysisSchema, documentClassificationSchema, factExtractionSchema, mockAi } from "./services/mockAi";

const source = { documentId: "doc-1", page: 1, label: "Lettre de refus" };

describe("mockAi gouverné", () => {
  it("valide chaque famille de sortie contre un schéma Zod et conserve les sources", () => {
    const classification = mockAi.classifyDocument("denial-letter.pdf", source);
    const extraction = mockAi.extractCaseFacts([{ label: "Numéro de dossier", value: "RV-1048", source }]);
    const analysis = mockAi.analyzeDenial({ payer: "Northstar", reason: "Documentation insuffisante", sources: [source] });
    const missing = mockAi.identifyMissingEvidence({ sources: [source], required: ["Compte rendu clinique"] });
    const draft = mockAi.draftAppeal({ payer: "Northstar", caseReference: "RV-1048", sources: [source], approvedFacts: [] });
    const rule = mockAi.summarizePayerRule("Politique de démonstration", source);
    const summary = mockAi.generateCaseSummary("RV-1048", [source]);

    expect(documentClassificationSchema.parse(classification).requiresHumanReview).toBe(true);
    expect(factExtractionSchema.parse(extraction).sourceReferences).toHaveLength(1);
    expect(caseAnalysisSchema.parse(analysis).warnings[0]).toContain("Simulation");
    expect(caseAnalysisSchema.parse(missing).missingInformation).toContain("Compte rendu clinique");
    expect(appealDraftSchema.parse(draft).content).toContain("RV-1048");
    expect(caseAnalysisSchema.parse(rule).confidence).toBeGreaterThan(0);
    expect(caseAnalysisSchema.parse(summary).sourceReferences[0].documentId).toBe("doc-1");
  });
});
