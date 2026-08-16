export type RevoraCaseStatus =
  | "intake" | "needs_information" | "under_analysis" | "drafting_appeal" | "awaiting_clinical_review"
  | "awaiting_approval" | "ready_for_submission" | "submitted" | "payer_response_pending"
  | "additional_information_requested" | "approved" | "partially_approved" | "denied" | "closed" | "escalated";

export type RevoraCase = {
  id: string;
  reference: string;
  patientReference: string;
  caseType: "Claim Denial" | "Prior Authorization";
  payer: string;
  status: RevoraCaseStatus;
  priority: "low" | "normal" | "high" | "critical";
  deadline: string;
  amountAtRisk: number;
  recoveredAmount: number;
  denialReason: string;
  assignee: string;
  memberId: string;
};

const caseTemplates: Array<Omit<RevoraCase, "id" | "reference" | "patientReference" | "deadline"> & { deadlineOffset: number }> = [
  { caseType: "Claim Denial", payer: "Northstar Health", status: "awaiting_approval", priority: "high", deadlineOffset: 1, amountAtRisk: 8420, recoveredAmount: 0, denialReason: "Documentation insuffisante", assignee: "Morgan Lee", memberId: "•••• 1048" },
  { caseType: "Prior Authorization", payer: "Evergreen PPO", status: "needs_information", priority: "critical", deadlineOffset: -1, amountAtRisk: 12900, recoveredAmount: 0, denialReason: "Autorisation préalable absente", assignee: "Amelia Hart", memberId: "•••• 8021" },
  { caseType: "Claim Denial", payer: "Northstar Health", status: "under_analysis", priority: "normal", deadlineOffset: 4, amountAtRisk: 3780, recoveredAmount: 0, denialReason: "Code ou modificateur non concordant", assignee: "Morgan Lee", memberId: "•••• 6392" },
  { caseType: "Claim Denial", payer: "ApexCare", status: "payer_response_pending", priority: "normal", deadlineOffset: 16, amountAtRisk: 6720, recoveredAmount: 0, denialReason: "Nécessité non établie", assignee: "Amelia Hart", memberId: "•••• 2938" },
  { caseType: "Prior Authorization", payer: "Meridian Benefit", status: "additional_information_requested", priority: "high", deadlineOffset: 2, amountAtRisk: 9550, recoveredAmount: 0, denialReason: "Pièces complémentaires demandées", assignee: "Jordan Kim", memberId: "•••• 4471" },
  { caseType: "Claim Denial", payer: "Evergreen PPO", status: "approved", priority: "normal", deadlineOffset: 9, amountAtRisk: 5180, recoveredAmount: 5180, denialReason: "Défaut administratif corrigé", assignee: "Morgan Lee", memberId: "•••• 9084" },
  { caseType: "Claim Denial", payer: "ApexCare", status: "drafting_appeal", priority: "high", deadlineOffset: 5, amountAtRisk: 7440, recoveredAmount: 0, denialReason: "Délai de dépôt contesté", assignee: "Jordan Kim", memberId: "•••• 3916" },
  { caseType: "Prior Authorization", payer: "Northstar Health", status: "intake", priority: "normal", deadlineOffset: 12, amountAtRisk: 4340, recoveredAmount: 0, denialReason: "Révision initiale requise", assignee: "Amelia Hart", memberId: "•••• 2840" },
  { caseType: "Claim Denial", payer: "Meridian Benefit", status: "escalated", priority: "critical", deadlineOffset: -3, amountAtRisk: 14750, recoveredAmount: 0, denialReason: "Échéance dépassée", assignee: "Morgan Lee", memberId: "•••• 7503" },
  { caseType: "Claim Denial", payer: "Evergreen PPO", status: "submitted", priority: "normal", deadlineOffset: 18, amountAtRisk: 2980, recoveredAmount: 0, denialReason: "Coordination des prestations", assignee: "Jordan Kim", memberId: "•••• 2669" },
  { caseType: "Prior Authorization", payer: "ApexCare", status: "awaiting_clinical_review", priority: "high", deadlineOffset: 3, amountAtRisk: 11300, recoveredAmount: 0, denialReason: "Justification complémentaire", assignee: "Amelia Hart", memberId: "•••• 6130" },
  { caseType: "Claim Denial", payer: "Northstar Health", status: "closed", priority: "low", deadlineOffset: 30, amountAtRisk: 1840, recoveredAmount: 1840, denialReason: "Dossier résolu", assignee: "Morgan Lee", memberId: "•••• 4235" },
  { caseType: "Prior Authorization", payer: "Meridian Benefit", status: "under_analysis", priority: "normal", deadlineOffset: 7, amountAtRisk: 7850, recoveredAmount: 0, denialReason: "Critère administratif à confirmer", assignee: "Jordan Kim", memberId: "•••• 8806" },
  { caseType: "Claim Denial", payer: "ApexCare", status: "denied", priority: "high", deadlineOffset: 6, amountAtRisk: 9200, recoveredAmount: 0, denialReason: "Refus maintenu", assignee: "Morgan Lee", memberId: "•••• 1920" },
  { caseType: "Claim Denial", payer: "Evergreen PPO", status: "ready_for_submission", priority: "high", deadlineOffset: 2, amountAtRisk: 6100, recoveredAmount: 0, denialReason: "Données d’inscription incomplètes", assignee: "Amelia Hart", memberId: "•••• 7731" },
  { caseType: "Prior Authorization", payer: "Northstar Health", status: "intake", priority: "low", deadlineOffset: 21, amountAtRisk: 5250, recoveredAmount: 0, denialReason: "Soumis pour évaluation", assignee: "Jordan Kim", memberId: "•••• 4052" },
  { caseType: "Claim Denial", payer: "Meridian Benefit", status: "partially_approved", priority: "normal", deadlineOffset: 10, amountAtRisk: 13600, recoveredAmount: 6800, denialReason: "Prise en charge partielle", assignee: "Morgan Lee", memberId: "•••• 5527" },
  { caseType: "Prior Authorization", payer: "ApexCare", status: "needs_information", priority: "high", deadlineOffset: 0, amountAtRisk: 8920, recoveredAmount: 0, denialReason: "Document clinique manquant", assignee: "Amelia Hart", memberId: "•••• 1119" },
  { caseType: "Claim Denial", payer: "Northstar Health", status: "payer_response_pending", priority: "normal", deadlineOffset: 14, amountAtRisk: 4640, recoveredAmount: 0, denialReason: "Demande de réexamen transmise", assignee: "Jordan Kim", memberId: "•••• 8075" },
  { caseType: "Claim Denial", payer: "Evergreen PPO", status: "under_analysis", priority: "normal", deadlineOffset: 8, amountAtRisk: 3550, recoveredAmount: 0, denialReason: "Délai de traitement", assignee: "Morgan Lee", memberId: "•••• 2662" },
];

export const demoCases: RevoraCase[] = caseTemplates.map((item, index) => {
  const date = new Date();
  date.setDate(date.getDate() + item.deadlineOffset);
  return {
    ...item,
    id: `case-${index + 1}`,
    reference: `RV-${String(1048 + index * 7).padStart(4, "0")}`,
    patientReference: `PT-${String(2041 + index * 13).padStart(5, "0")}`,
    deadline: date.toISOString(),
  };
});

export const demoTimeline = [
  { id: "evt-1", type: "Brouillon généré", actor: "Morgan Lee", when: "Il y a 32 minutes", detail: "Mode IA simulé · 4 sources référencées" },
  { id: "evt-2", type: "Faits revus", actor: "Amelia Hart", when: "Il y a 1 h 18", detail: "2 faits confirmés, 1 élément à compléter" },
  { id: "evt-3", type: "Document ajouté", actor: "Morgan Lee", when: "Hier", detail: "Lettre de refus · état : prêt pour revue" },
  { id: "evt-4", type: "Dossier créé", actor: "Morgan Lee", when: "12 août 2026", detail: "Assigné à l’équipe d’appels" },
];

export const demoRules = [
  { id: "rule-1", payer: "Northstar Health", state: "NY", category: "Imagerie diagnostique", title: "Réexamen des refus de documentation", version: "v3", effective: "01 juin 2026", verification: "Vérifiée", deadline: "90 jours", source: "Politique revue en interne" },
  { id: "rule-2", payer: "ApexCare", state: "CA", category: "Services ambulatoires", title: "Exigences d’autorisation préalable", version: "v2", effective: "15 mai 2026", verification: "À revoir", deadline: "60 jours", source: "Document fournisseur importé" },
  { id: "rule-3", payer: "Evergreen PPO", state: "IL", category: "Interventions spécialisées", title: "Checklist de pièces justificatives", version: "v5", effective: "01 juillet 2026", verification: "Vérifiée", deadline: "180 jours", source: "Référentiel validé" },
];
