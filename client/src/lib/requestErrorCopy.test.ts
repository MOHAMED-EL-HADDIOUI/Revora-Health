import { describe, expect, it } from "vitest";
import { requestErrorMessage, requestErrorScope } from "./requestErrorCopy";

describe("messages d’erreur administratifs", () => {
  it("distingue le chargement et l’export d’activité des autres procédures", () => {
    expect(requestErrorScope([["revora", "audit", "list"]])).toBe("activity");
    expect(requestErrorScope([["revora", "audit", "export"]])).toBe("activityExport");
    expect(requestErrorScope([["revora", "members", "invite"]])).toBe("invitation");
    expect(requestErrorScope([["revora", "documents", "upload"]])).toBe("document");
  });

  it("fournit une indication actionnable dans chaque langue prise en charge", () => {
    expect(requestErrorMessage("activityExport", "fr")).toContain("export CSV");
    expect(requestErrorMessage("invitation", "en")).toContain("invitation");
    expect(requestErrorMessage("activity", "es")).toContain("actividad");
    expect(requestErrorMessage("document", "fr")).toContain("20 Mo");
  });
});
