import { afterEach, describe, expect, it, vi } from "vitest";
import { evaluateInvitation } from "./invitations";
import { createTranslationExport } from "./translationExports";
import { createActivityExport } from "./activityExport";
import { sendOrganizationInvitationEmail } from "./invitationEmail";

describe("contrôles d’invitation", () => {
  it("refuse une adresse différente et une invitation expirée avant toute activation", () => {
    const expiresAt = new Date("2026-08-15T12:00:00.000Z");
    expect(evaluateInvitation("pending", expiresAt, "member@revora.test", "other@revora.test", new Date("2026-08-15T11:00:00.000Z"))).toBe("email_mismatch");
    expect(evaluateInvitation("pending", expiresAt, "member@revora.test", "member@revora.test", new Date("2026-08-15T12:00:01.000Z"))).toBe("expired");
  });

  it("n’accepte qu’une invitation pending, non expirée et associée au bon e-mail", () => {
    expect(evaluateInvitation("pending", new Date("2026-08-16T12:00:00.000Z"), "Member@revora.test", "member@revora.test", new Date("2026-08-15T12:00:00.000Z"))).toBe("accepted");
    expect(evaluateInvitation("cancelled", new Date("2026-08-16T12:00:00.000Z"), "member@revora.test", "member@revora.test")).toBe("cancelled");
    expect(evaluateInvitation("accepted", new Date("2026-08-16T12:00:00.000Z"), "member@revora.test", "member@revora.test")).toBe("already_accepted");
  });
});

describe("exports de traductions", () => {
  const rows = [{ language: "fr", translationKey: "home.title", value: "Bonjour, \"équipe\"", updatedAt: new Date("2026-08-15T12:00:00.000Z") }];
  it("produit un CSV échappé utilisable dans une revue éditoriale", () => {
    const result = createTranslationExport(7, "csv", rows);
    expect(result.fileName).toBe("revora-translations-7.csv");
    expect(result.content).toContain('"Bonjour, ""équipe"""');
  });
  it("produit un JSON complet et typé", () => {
    const result = createTranslationExport(7, "json", rows);
    expect(result.mimeType).toBe("application/json");
    expect(JSON.parse(result.content)[0].translationKey).toBe("home.title");
  });
});

describe("remise et export administratifs", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("conserve l’invitation lorsqu’aucun fournisseur e-mail n’est configuré", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const result = await sendOrganizationInvitationEmail({
      recipientEmail: "member@revora.test",
      organizationName: "Harborview Medical",
      inviterName: "Morgan Lee",
      role: "billing_specialist",
      expiresAt: new Date("2026-08-22T12:00:00.000Z"),
      acceptUrl: "https://revora.test/accept-invitation?token=single-use-token",
    });
    expect(result.status).toBe("not_configured");
    expect(result.error).toContain("RESEND_API_KEY");
  });

  it("produit un CSV d’activité avec les métadonnées et un acteur système", () => {
    const result = createActivityExport(7, [{
      audit: { id: 4, action: "member.invited", entityType: "invitation", entityId: "14", createdAt: new Date("2026-08-15T12:00:00.000Z"), metadataJson: { role: "admin" } },
      actor: null,
    }]);
    expect(result.fileName).toBe("revora-activite-org-7.csv");
    expect(result.content).toContain("Système");
    expect(result.content).toContain('"member.invited"');
    expect(result.content).toContain('"{""role"":""admin""}"');
  });
});
