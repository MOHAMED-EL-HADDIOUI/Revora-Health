export type TranslationExportRow = { language: string; translationKey: string; value: string; updatedAt?: Date | null };

export function createTranslationExport(organizationId: number, format: "csv" | "json", records: TranslationExportRow[]) {
  if (format === "json") return { fileName: `revora-translations-${organizationId}.json`, mimeType: "application/json", content: JSON.stringify(records, null, 2) };
  const escape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return { fileName: `revora-translations-${organizationId}.csv`, mimeType: "text/csv", content: ["language,key,value,updatedAt", ...records.map(row => [row.language, row.translationKey, row.value, row.updatedAt?.toISOString()].map(escape).join(","))].join("\n") };
}
