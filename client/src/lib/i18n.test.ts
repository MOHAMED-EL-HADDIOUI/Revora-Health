import { describe, expect, it } from "vitest";
import { detectBrowserLanguage, formatCurrency, formatDateTime, normalizeLanguage, translate } from "./i18n";

describe("internationalisation", () => {
  it("normalise la langue persistée et protège la valeur par défaut", () => {
    expect(normalizeLanguage("en")).toBe("en");
    expect(normalizeLanguage("invalid", "fr")).toBe("fr");
  });

  it("retourne un libellé dans le catalogue actif", () => {
    expect(translate("en", "home.signIn")).toBe("Sign in");
    expect(translate("fr", "home.signIn")).toBe("Se connecter");
    expect(translate("es", "home.signIn")).toBe("Iniciar sesión");
  });

  it("formate les montants suivant la locale active", () => {
    expect(formatCurrency(8420, "en")).toContain("8,420");
    expect(formatCurrency(8420, "fr")).toContain("8 420");
  });

  it("fournit les libellés français et anglais du flux de création de dossier", () => {
    expect(translate("fr", "newCase.create")).toBe("Créer le dossier");
    expect(translate("en", "newCase.create")).toBe("Create case");
    expect(translate("en", "newCase.patientReference")).toBe("Patient reference");
  });

  it("détecte une langue compatible dans les préférences navigateur", () => {
    expect(detectBrowserLanguage(["es-MX", "en-US"])).toBe("es");
    expect(detectBrowserLanguage(["de-DE", "en-GB"])).toBe("en");
    expect(detectBrowserLanguage(["de-DE"])).toBe("fr");
  });

  it("formate une heure dans le fuseau de l’organisation", () => {
    const instant = "2026-08-15T16:00:00.000Z";
    expect(formatDateTime(instant, "en", "America/New_York")).toContain("12:00");
    expect(formatDateTime(instant, "es", "Europe/Madrid")).toMatch(/18:00|18\.00/);
  });
});
