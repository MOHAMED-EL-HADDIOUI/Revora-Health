import { describe, expect, it } from "vitest";
import { hasPermission } from "./domain";

describe("administration d'organisation", () => {
  it("réserve les invitations et les exports de traductions aux owner et admin", () => {
    expect(hasPermission("owner", "member:manage")).toBe(true);
    expect(hasPermission("admin", "member:manage")).toBe(true);
    expect(hasPermission("owner", "translation:manage")).toBe(true);
    expect(hasPermission("admin", "translation:manage")).toBe(true);
  });

  it("interdit les contrôles administratifs aux rôles opérationnels ou lecture seule", () => {
    for (const role of ["billing_specialist", "clinical_reviewer", "read_only_reviewer"] as const) {
      expect(hasPermission(role, "member:manage")).toBe(false);
      expect(hasPermission(role, "translation:manage")).toBe(false);
    }
  });
});
