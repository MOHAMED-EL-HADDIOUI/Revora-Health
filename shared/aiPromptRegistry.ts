// Registre central des identifiants de version du fournisseur IA simulé (MVP).
// Toute sortie mock est estampillée avec ces valeurs (voir
// server/services/mockAi.ts) afin que la traçabilité (modèle + version de
// prompt) soit vérifiable par les tests d'évaluation et les audits.
// Un futur fournisseur réel remplacera ce fichier par ses propres
// identifiants côté serveur — le client ne doit jamais inventer ces valeurs.
export const MOCK_AI_MODEL = "revora-mock-v1";
export const MOCK_APPEAL_PROMPT_VERSION = "mock-appeal-1";
export const MOCK_ANALYSIS_PROMPT_VERSION = "mock-analysis-1";

// Version de prompt par opération mock : toute modification du texte ou de la
// logique d'une opération doit incrémenter sa version ici.
export const MOCK_AI_PROMPT_VERSIONS = {
  classifyDocument: "mock-classify-1",
  extractCaseFacts: "mock-extract-1",
  analyzeDenial: MOCK_ANALYSIS_PROMPT_VERSION,
  identifyMissingEvidence: "mock-evidence-1",
  draftAppeal: MOCK_APPEAL_PROMPT_VERSION,
  summarizePayerRule: "mock-rule-summary-1",
  generateCaseSummary: "mock-case-summary-1",
} as const;

export type MockAiPromptId = keyof typeof MOCK_AI_PROMPT_VERSIONS;