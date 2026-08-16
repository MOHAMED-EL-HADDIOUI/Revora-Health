export type ActivityExportRow = {
  audit: { id: number; action: string; entityType: string; entityId: string; createdAt: Date; metadataJson: unknown };
  actor: { id: number; name: string | null; email: string | null } | null;
};

function escapeCsv(value: unknown) {
  const text = value == null ? "" : typeof value === "string" ? value : JSON.stringify(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function createActivityExport(organizationId: number, rows: ActivityExportRow[]) {
  const header = ["timestamp_utc", "actor", "actor_email", "action", "entity_type", "entity_id", "metadata"];
  const body = rows.map(row => [
    row.audit.createdAt.toISOString(),
    row.actor?.name ?? "Système",
    row.actor?.email ?? "",
    row.audit.action,
    row.audit.entityType,
    row.audit.entityId,
    row.audit.metadataJson,
  ].map(escapeCsv).join(","));
  return { content: [header.join(","), ...body].join("\n"), fileName: `revora-activite-org-${organizationId}.csv`, mimeType: "text/csv;charset=utf-8" };
}
