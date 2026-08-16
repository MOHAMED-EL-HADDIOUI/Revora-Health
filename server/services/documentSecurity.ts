import { TRPCError } from "@trpc/server";

export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

export const documentMimeTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "text/plain",
] as const;

export type DocumentMimeType = (typeof documentMimeTypes)[number];

const extensionsByMime: Record<DocumentMimeType, readonly string[]> = {
  "application/pdf": ["pdf"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "text/plain": ["txt"],
};

function fail(message: string): never {
  throw new TRPCError({ code: "BAD_REQUEST", message });
}

function normalizedBase64(value: string) {
  const trimmed = value.trim();
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(trimmed) || trimmed.length % 4 !== 0) {
    fail("Le contenu du fichier doit être encodé en base64 valide.");
  }
  return trimmed;
}

function hasExpectedSignature(bytes: Buffer, mimeType: DocumentMimeType) {
  if (mimeType === "application/pdf") return bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  if (mimeType === "image/jpeg") return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/png") return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const text = bytes.toString("utf8");
  return !bytes.includes(0) && !text.includes("\uFFFD");
}

export function validateDocumentMetadata(fileName: string, mimeType: DocumentMimeType, fileSize: number) {
  if (!Number.isInteger(fileSize) || fileSize < 1 || fileSize > MAX_DOCUMENT_BYTES) {
    fail("Le fichier doit faire entre 1 octet et 20 Mo.");
  }
  const extension = fileName.trim().split(".").pop()?.toLowerCase();
  if (!extension || !extensionsByMime[mimeType].includes(extension)) {
    fail("L’extension du fichier ne correspond pas au type MIME déclaré.");
  }
}

export function validateDocumentUpload(input: { fileName: string; mimeType: DocumentMimeType; base64: string }) {
  const base64 = normalizedBase64(input.base64);
  const bytes = Buffer.from(base64, "base64");
  if (!bytes.length || bytes.length > MAX_DOCUMENT_BYTES || bytes.toString("base64") !== base64) {
    fail("Le fichier doit faire entre 1 octet et 20 Mo et être encodé correctement.");
  }
  validateDocumentMetadata(input.fileName, input.mimeType, bytes.length);
  if (!hasExpectedSignature(bytes, input.mimeType)) {
    fail("Le contenu du fichier ne correspond pas au type MIME déclaré.");
  }
  return bytes;
}
