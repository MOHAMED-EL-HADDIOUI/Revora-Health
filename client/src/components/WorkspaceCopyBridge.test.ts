import { describe, expect, it } from "vitest";
import { localizeWorkspaceCopy } from "./WorkspaceCopyBridge";

describe("localizeWorkspaceCopy", () => {
  it("traduit les libellés historiques du cockpit vers l’anglais", () => {
    expect(localizeWorkspaceCopy("Résumé du dossier", "en")).toBe("Case summary");
    expect(localizeWorkspaceCopy("Déposez un document ou parcourez vos fichiers", "en")).toBe("Drop a document or browse your files");
  });

  it("restaure les libellés français lorsqu’on revient à la langue française", () => {
    expect(localizeWorkspaceCopy("Case summary", "fr")).toBe("Résumé du dossier");
  });

  it("localise les types de dossier affichés dans les listes", () => {
    expect(localizeWorkspaceCopy("Claim Denial", "fr")).toBe("Refus de remboursement");
    expect(localizeWorkspaceCopy("Prior Authorization", "fr")).toBe("Autorisation préalable");
  });

  it("localise les contrôles administratifs en espagnol", () => {
    expect(localizeWorkspaceCopy("Membres de l’équipe", "es")).toBe("Miembros del equipo");
    expect(localizeWorkspaceCopy("Créer l’invitation", "es")).toBe("Crear invitación");
    expect(localizeWorkspaceCopy("Billing specialist", "es")).toBe("Especialista de facturación");
    expect(localizeWorkspaceCopy("Valeur validée", "es")).toBe("Valor validado");
  });
});
