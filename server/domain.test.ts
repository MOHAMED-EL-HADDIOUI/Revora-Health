import { describe, expect, it } from "vitest";
import { assertCaseTransition, deadlineUrgency, documentInputSchema, hasPermission } from "./domain";
import { appealDraftSchema, mockAi } from "./services/mockAi";

describe("contrôles métier Revora", () => {
  it("refuse une transition de statut invalide", () => {
    expect(() => assertCaseTransition("intake", "submitted")).toThrow("Invalid case status transition");
    expect(() => assertCaseTransition("awaiting_approval", "ready_for_submission")).not.toThrow();
  });

  it("calcule l’urgence à partir de l’échéance", () => {
    const now = new Date("2026-08-15T12:00:00.000Z");
    expect(deadlineUrgency(new Date("2026-08-15T11:59:59.000Z"), now)).toBe("overdue");
    expect(deadlineUrgency(new Date("2026-08-16T11:00:00.000Z"), now)).toBe("urgent");
    expect(deadlineUrgency(new Date("2026-08-19T12:00:00.000Z"), now)).toBe("due_soon");
  });

  it("applique les droits par rôle", () => {
    expect(hasPermission("clinical_reviewer", "case:approve")).toBe(true);
    expect(hasPermission("read_only_reviewer", "case:write")).toBe(false);
  });

  it("valide les métadonnées documentaires et les sorties IA simulées", () => {
    expect(documentInputSchema.safeParse({ fileName: "denial.pdf", mimeType: "application/pdf", fileSize: 1024 }).success).toBe(true);
    expect(documentInputSchema.safeParse({ fileName: "script.exe", mimeType: "application/x-msdownload", fileSize: 1024 }).success).toBe(false);
    const result = mockAi.draftAppeal({ payer: "Northstar", caseReference: "RV-1001", approvedFacts: [], sources: [{ documentId: "doc-1", page: 1, label: "Denial letter" }] });
    expect(appealDraftSchema.safeParse(result).success).toBe(true);
    expect(result.requiresHumanReview).toBe(true);
  });
});
