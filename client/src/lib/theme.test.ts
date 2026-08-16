import { describe, expect, it } from "vitest";
import { nextTheme, normalizeStoredTheme } from "./theme";

describe("préférences de thème", () => {
  it("accepte uniquement les thèmes pris en charge", () => {
    expect(normalizeStoredTheme("dark")).toBe("dark");
    expect(normalizeStoredTheme("light")).toBe("light");
    expect(normalizeStoredTheme("system", "dark")).toBe("dark");
  });

  it("bascule entre les deux thèmes", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });
});
