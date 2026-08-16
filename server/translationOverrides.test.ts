import { describe, expect, it } from "vitest";
import { hasPermission } from "./domain";

describe("administration des traductions", () => {
  it("réserve les modifications de terminologie aux rôles de gestion", () => {
    expect(hasPermission("owner", "translation:manage")).toBe(true);
    expect(hasPermission("admin", "translation:manage")).toBe(true);
    expect(hasPermission("billing_specialist", "translation:manage")).toBe(false);
    expect(hasPermission("read_only_reviewer", "translation:manage")).toBe(false);
  });

  it("réserve le fuseau de l’organisation aux rôles de gestion", () => {
    expect(hasPermission("owner", "organization:manage")).toBe(true);
    expect(hasPermission("clinical_reviewer", "organization:manage")).toBe(false);
  });
});
