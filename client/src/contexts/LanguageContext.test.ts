import { describe, expect, it } from "vitest";
import { resolveInitialLanguage } from "./LanguageContext";

describe("resolveInitialLanguage", () => {
  it("uses a shareable URL language in priority over persisted preference", () => {
    expect(resolveInitialLanguage("?lang=en", "fr")).toBe("en");
    expect(resolveInitialLanguage("?lang=fr", "en")).toBe("fr");
  });

  it("falls back safely to the persisted language or French", () => {
    expect(resolveInitialLanguage("?lang=unsupported", "en")).toBe("fr");
    expect(resolveInitialLanguage("", "en")).toBe("en");
  });
});
