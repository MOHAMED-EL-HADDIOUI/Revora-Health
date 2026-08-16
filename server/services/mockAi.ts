import { z } from "zod";
import { MOCK_AI_MODEL, MOCK_AI_PROMPT_VERSIONS, MOCK_APPEAL_PROMPT_VERSION } from "../../shared/aiPromptRegistry";
import { sourceReferenceSchema } from "../domain";

// Fournisseur IA local de simulation (MVP).
// Toutes les sorties sont déterministes, validées par Zod, sourcées et
// explicitement étiquetées « Simulation ». Aucun fournisseur IA réel n'est
// utilisé — un futur adaptateur devra respecter exactement ce contrat
// (voir server/services/aiProvider.ts). Les identifiants de version (modèle,
// prompt) sont centralisés dans shared/aiPromptRegistry.ts.
export { MOCK_AI_MODEL, MOCK_APPEAL_PROMPT_VERSION };

export type SourceReference = z.infer<typeof sourceReferenceSchema>;
export type ExtractedFact = { label: string; value: string; source: SourceReference };

const SIMULATION_WARNING = "Simulation : sortie générée localement par un bouchon déterministe, aucun fournisseur IA réel n'est utilisé.";
const REVIEW_WARNING = "Relecture humaine obligatoire avant toute utilisation clinique ou administrative.";

export const documentClassificationSchema = z.object({
  documentType: z.enum(["denial_letter", "clinical_note", "medical_record", "payer_policy", "appeal_letter", "other"]),
  confidence: z.number().min(0).max(1),
  generatedByModel: z.string().min(1),
  promptVersion: z.string().min(1),
  requiresHumanReview: z.literal(true),
  sourceReferences: z.array(sourceReferenceSchema).min(1),
  warnings: z.array(z.string()).min(1),
});

export const factExtractionSchema = z.object({
  facts: z.array(z.object({ label: z.string().min(1).max(240), value: z.string().min(1).max(2_000), confidence: z.number().min(0).max(1), source: sourceReferenceSchema })),
  sourceReferences: z.array(sourceReferenceSchema),
  generatedByModel: z.string().min(1),
  promptVersion: z.string().min(1),
  requiresHumanReview: z.literal(true),
  warnings: z.array(z.string()).min(1),
});

export const caseAnalysisSchema = z.object({
  summary: z.string().min(1),
  denialClassification: z.string().nullable(),
  missingInformation: z.array(z.string()),
  recommendedActions: z.array(z.string()),
  confidence: z.number().min(0).max(1),
  generatedByModel: z.string().min(1),
  promptVersion: z.string().min(1),
  sourceReferences: z.array(sourceReferenceSchema),
  requiresHumanReview: z.literal(true),
  warnings: z.array(z.string()).min(1),
});

export const appealDraftSchema = z.object({
  content: z.string().min(1),
  generatedByModel: z.string().min(1),
  promptVersion: z.string().min(1),
  sourceReferences: z.array(sourceReferenceSchema),
  requiresHumanReview: z.literal(true),
  warnings: z.array(z.string()).min(1),
});

export type DocumentClassification = z.infer<typeof documentClassificationSchema>;
export type FactExtraction = z.infer<typeof factExtractionSchema>;
export type CaseAnalysis = z.infer<typeof caseAnalysisSchema>;
export type AppealDraft = z.infer<typeof appealDraftSchema>;

function dedupeSources(sources: SourceReference[]) {
  const seen = new Map<string, SourceReference>();
  for (const source of sources) seen.set(`${source.documentId}#${source.page ?? ""}#${source.label}`, source);
  return Array.from(seen.values());
}

function inferDocumentType(fileName: string): DocumentClassification["documentType"] {
  const name = fileName.toLowerCase();
  if (/(refus|denial|rejection)/.test(name)) return "denial_letter";
  if (/(clinique|clinical|compte.rendu)/.test(name)) return "clinical_note";
  if (/(dossier|record|antécédent)/.test(name)) return "medical_record";
  if (/(politique|policy|guide|règle|rule)/.test(name)) return "payer_policy";
  if (/(recours|appeal|contestation)/.test(name)) return "appeal_letter";
  return "other";
}

export const mockAi = {
  name: MOCK_AI_MODEL,
  classifyDocument(fileName: string, source: SourceReference): DocumentClassification {
    return documentClassificationSchema.parse({
      documentType: inferDocumentType(fileName),
      confidence: 0.72,
      generatedByModel: MOCK_AI_MODEL,
      promptVersion: MOCK_AI_PROMPT_VERSIONS.classifyDocument,
      requiresHumanReview: true,
      sourceReferences: [source],
      warnings: [SIMULATION_WARNING, REVIEW_WARNING, `Classification heuristique fondée uniquement sur le nom de fichier « ${fileName} ».`],
    });
  },

  extractCaseFacts(facts: ExtractedFact[]): FactExtraction {
    return factExtractionSchema.parse({
      facts: facts.map(fact => ({ ...fact, confidence: 0.85 })),
      sourceReferences: dedupeSources(facts.map(fact => fact.source)),
      generatedByModel: MOCK_AI_MODEL,
      promptVersion: MOCK_AI_PROMPT_VERSIONS.extractCaseFacts,
      requiresHumanReview: true,
      warnings: [SIMULATION_WARNING, REVIEW_WARNING],
    });
  },

  analyzeDenial(input: { payer: string; reason: string | null; sources: SourceReference[] }): CaseAnalysis {
    const reason = input.reason?.trim() || null;
    return caseAnalysisSchema.parse({
      summary: reason
        ? `Analyse simulée du refus de ${input.payer} : le motif invoqué est « ${reason} ». Une vérification documentaire est recommandée avant la rédaction du recours.`
        : `Analyse simulée du refus de ${input.payer} : aucun motif renseigné. La lettre de refus doit être relue pour identifier le motif exact.`,
      denialClassification: reason,
      missingInformation: reason && /documentation|insuffisan|missing|pièce/i.test(reason) ? ["Documentation clinique complète", "Justification médicale de la prise en charge"] : [],
      recommendedActions: ["Vérifier la lettre de refus originale", "Rassembler les pièces justificatives manquantes", "Préparer un projet de recours pour relecture humaine"],
      confidence: 0.68,
      generatedByModel: MOCK_AI_MODEL,
      promptVersion: MOCK_AI_PROMPT_VERSIONS.analyzeDenial,
      sourceReferences: dedupeSources(input.sources),
      requiresHumanReview: true,
      warnings: [SIMULATION_WARNING, REVIEW_WARNING],
    });
  },

  identifyMissingEvidence(input: { sources: SourceReference[]; required: string[] }): CaseAnalysis {
    return caseAnalysisSchema.parse({
      summary: input.required.length > 0 ? `Pièces manquantes identifiées (simulation) : ${input.required.join(", ")}.` : "Aucune pièce supplémentaire n'est requise d'après les règles simulées.",
      denialClassification: null,
      missingInformation: [...input.required],
      recommendedActions: input.required.map(item => `Obtenir : ${item}`),
      confidence: 0.75,
      generatedByModel: MOCK_AI_MODEL,
      promptVersion: MOCK_AI_PROMPT_VERSIONS.identifyMissingEvidence,
      sourceReferences: dedupeSources(input.sources),
      requiresHumanReview: true,
      warnings: [SIMULATION_WARNING, REVIEW_WARNING],
    });
  },

  draftAppeal(input: { payer: string; caseReference: string; sources: SourceReference[]; approvedFacts: ExtractedFact[] }): AppealDraft {
    const sections = [
      `Objet : Recours concernant le dossier ${input.caseReference}`,
      "Madame, Monsieur,",
      `Nous contestons par la présente la décision rendue par ${input.payer} concernant le dossier ${input.caseReference}.`,
    ];
    if (input.approvedFacts.length > 0) {
      sections.push(`Éléments de référence :\n${input.approvedFacts.map(fact => `- ${fact.label} : ${fact.value}`).join("\n")}`);
    }
    sections.push(
      "Au vu des pièces jointes et des éléments rappelés ci-dessus, nous demandons le réexamen de cette décision.",
      "Ce projet a été généré par un outil de simulation ; il doit être relu, complété et approuvé par un professionnel habilité avant tout envoi.",
    );
    return appealDraftSchema.parse({
      content: sections.join("\n\n"),
      generatedByModel: MOCK_AI_MODEL,
      promptVersion: MOCK_APPEAL_PROMPT_VERSION,
      sourceReferences: dedupeSources([...input.sources, ...input.approvedFacts.map(fact => fact.source)]),
      requiresHumanReview: true,
      warnings: [SIMULATION_WARNING, REVIEW_WARNING],
    });
  },

  summarizePayerRule(rule: string, source: SourceReference): CaseAnalysis {
    return caseAnalysisSchema.parse({
      summary: `Synthèse simulée de la règle payeur : « ${rule} ». Cette synthèse ne remplace pas la lecture du document source.`,
      denialClassification: null,
      missingInformation: [],
      recommendedActions: ["Confronter la synthèse au texte officiel avant toute décision"],
      confidence: 0.9,
      generatedByModel: MOCK_AI_MODEL,
      promptVersion: MOCK_AI_PROMPT_VERSIONS.summarizePayerRule,
      sourceReferences: [source],
      requiresHumanReview: true,
      warnings: [SIMULATION_WARNING, REVIEW_WARNING],
    });
  },

  generateCaseSummary(caseReference: string, sources: SourceReference[]): CaseAnalysis {
    return caseAnalysisSchema.parse({
      summary: `Synthèse simulée du dossier ${caseReference} : dossier en cours de traitement, pièces référencées consultées localement, aucune donnée transmise à un service externe.`,
      denialClassification: null,
      missingInformation: [],
      recommendedActions: ["Valider la synthèse avec l'équipe en charge du dossier"],
      confidence: 0.8,
      generatedByModel: MOCK_AI_MODEL,
      promptVersion: MOCK_AI_PROMPT_VERSIONS.generateCaseSummary,
      sourceReferences: dedupeSources(sources),
      requiresHumanReview: true,
      warnings: [SIMULATION_WARNING, REVIEW_WARNING],
    });
  },
};