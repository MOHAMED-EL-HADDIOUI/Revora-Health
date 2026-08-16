import { beforeEach, describe, expect, it } from "vitest";
import { createDocumentReference, readDocumentReference } from "./documentAccess";
import { validateDocumentMetadata, validateDocumentUpload } from "./documentSecurity";

const originalSecret = process.env.JWT_SECRET;

beforeEach(() => {
  process.env.JWT_SECRET = "test-document-reference-secret-with-at-least-thirty-two-characters";
});

describe("sécurité des documents", () => {
  it("accepte un PDF cohérent et rejette un contenu incompatible avec son type déclaré", () => {
    const pdf = Buffer.from("%PDF-1.7\nrevora test").toString("base64");

    expect(validateDocumentUpload({ fileName: "decision.pdf", mimeType: "application/pdf", base64: pdf })).toEqual(Buffer.from("%PDF-1.7\nrevora test"));
    expect(() => validateDocumentUpload({ fileName: "decision.pdf", mimeType: "application/pdf", base64: Buffer.from("pas un PDF").toString("base64") })).toThrow("ne correspond pas au type MIME");
  });

  it("rejette une extension et un encodage non conformes", () => {
    expect(() => validateDocumentMetadata("decision.exe", "application/pdf", 12)).toThrow("extension");
    expect(() => validateDocumentUpload({ fileName: "decision.pdf", mimeType: "application/pdf", base64: "**non-base64**" })).toThrow("base64 valide");
  });

  it("scelle une clé de stockage dans une référence opaque et vérifie son audience", async () => {
    const storageKey = "revora/org-12/user-4/RV-1048/decision.pdf";
    const reference = await createDocumentReference(12, storageKey);

    expect(reference).not.toContain(storageKey);
    await expect(readDocumentReference(reference)).resolves.toEqual({ organizationId: 12, storageKey });
    await expect(readDocumentReference(`${reference}x`)).rejects.toThrow();
  });
});

process.on("exit", () => {
  process.env.JWT_SECRET = originalSecret;
});
