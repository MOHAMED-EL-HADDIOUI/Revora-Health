import { createHash } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";

const DOCUMENT_AUDIENCE = "revora-document-access";
const TTL_SECONDS = 30 * 24 * 60 * 60;

function accessKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("JWT_SECRET doit comporter au moins 32 caractères.");
  return createHash("sha256").update(`revora-document-reference:${secret}`).digest();
}

export async function createDocumentReference(organizationId: number, storageKey: string) {
  return new EncryptJWT({ organizationId, storageKey })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM", typ: "JWT" })
    .setIssuedAt()
    .setAudience(DOCUMENT_AUDIENCE)
    .setExpirationTime(Math.floor(Date.now() / 1000) + TTL_SECONDS)
    .encrypt(accessKey());
}

export async function readDocumentReference(reference: string) {
  const { payload } = await jwtDecrypt(reference, accessKey(), {
    audience: DOCUMENT_AUDIENCE,
    keyManagementAlgorithms: ["dir"],
    contentEncryptionAlgorithms: ["A256GCM"],
  });
  if (!Number.isInteger(payload.organizationId) || typeof payload.storageKey !== "string" || !payload.storageKey) {
    throw new Error("Référence de document invalide.");
  }
  return { organizationId: payload.organizationId as number, storageKey: payload.storageKey };
}
