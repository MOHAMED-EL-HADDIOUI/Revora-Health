import {
  bigint,
  boolean,
  decimal,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const organizations = mysqlTable("organizations", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull(),
  timezone: varchar("timezone", { length: 64 }).notNull().default("America/New_York"),
  retentionDays: int("retentionDays").notNull().default(2555),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("organizations_slug_unique").on(table.slug)]);

export const organizationTranslationOverrides = mysqlTable("organizationTranslationOverrides", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  language: mysqlEnum("language", ["fr", "en", "es"]).notNull(),
  translationKey: varchar("translationKey", { length: 180 }).notNull(),
  value: text("value").notNull(),
  updatedById: int("updatedById").notNull().references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [
  uniqueIndex("translation_override_org_language_key_unique").on(table.organizationId, table.language, table.translationKey),
  index("translation_override_org_language_idx").on(table.organizationId, table.language),
]);

export const organizationMembers = mysqlTable("organizationMembers", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  userId: int("userId").notNull().references(() => users.id),
  role: mysqlEnum("role", ["owner", "admin", "billing_specialist", "clinical_reviewer", "read_only_reviewer"]).notNull(),
  status: mysqlEnum("status", ["invited", "active", "suspended"]).notNull().default("invited"),
  timezone: varchar("timezone", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [
  uniqueIndex("member_org_user_unique").on(table.organizationId, table.userId),
  index("member_organization_idx").on(table.organizationId),
]);

export const organizationInvitations = mysqlTable("organizationInvitations", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  email: varchar("email", { length: 320 }).notNull(),
  role: mysqlEnum("role", ["admin", "billing_specialist", "clinical_reviewer", "read_only_reviewer"]).notNull(),
  timezone: varchar("timezone", { length: 64 }),
  token: varchar("token", { length: 96 }).notNull(),
  status: mysqlEnum("status", ["pending", "accepted", "cancelled", "expired"]).notNull().default("pending"),
  invitedById: int("invitedById").notNull().references(() => users.id),
  expiresAt: timestamp("expiresAt").notNull(),
  acceptedAt: timestamp("acceptedAt"),
  emailDeliveryStatus: mysqlEnum("emailDeliveryStatus", ["pending", "sent", "failed", "not_configured"]).notNull().default("pending"),
  emailSentAt: timestamp("emailSentAt"),
  emailDeliveryError: varchar("emailDeliveryError", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [
  uniqueIndex("invitation_token_unique").on(table.token),
  index("invitation_org_status_idx").on(table.organizationId, table.status),
]);

export const patientReferences = mysqlTable("patientReferences", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  internalReference: varchar("internalReference", { length: 100 }).notNull(),
  displayName: varchar("displayName", { length: 140 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [
  uniqueIndex("patient_reference_org_unique").on(table.organizationId, table.internalReference),
  index("patient_reference_org_idx").on(table.organizationId),
]);

export const caseStatuses = [
  "intake", "needs_information", "under_analysis", "drafting_appeal", "awaiting_clinical_review",
  "awaiting_approval", "ready_for_submission", "submitted", "payer_response_pending",
  "additional_information_requested", "approved", "partially_approved", "denied", "closed", "escalated",
] as const;

export const cases = mysqlTable("cases", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  patientReferenceId: int("patientReferenceId").notNull().references(() => patientReferences.id),
  caseType: mysqlEnum("caseType", ["claim_denial", "prior_authorization"]).notNull(),
  status: mysqlEnum("status", caseStatuses).notNull().default("intake"),
  payerName: varchar("payerName", { length: 160 }).notNull(),
  maskedMemberId: varchar("maskedMemberId", { length: 32 }),
  claimNumber: varchar("claimNumber", { length: 100 }),
  authorizationNumber: varchar("authorizationNumber", { length: 100 }),
  providerName: varchar("providerName", { length: 160 }),
  facilityName: varchar("facilityName", { length: 160 }),
  serviceDate: timestamp("serviceDate"),
  requestedServiceDate: timestamp("requestedServiceDate"),
  denialDate: timestamp("denialDate"),
  appealDeadline: timestamp("appealDeadline"),
  amountAtRisk: decimal("amountAtRisk", { precision: 13, scale: 2 }).notNull().default("0"),
  recoveredAmount: decimal("recoveredAmount", { precision: 13, scale: 2 }).notNull().default("0"),
  denialReason: varchar("denialReason", { length: 300 }),
  priority: mysqlEnum("priority", ["low", "normal", "high", "critical"]).notNull().default("normal"),
  assigneeId: int("assigneeId").references(() => users.id),
  createdById: int("createdById").notNull().references(() => users.id),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [
  index("case_org_status_idx").on(table.organizationId, table.status),
  index("case_org_payer_idx").on(table.organizationId, table.payerName),
  index("case_org_deadline_idx").on(table.organizationId, table.appealDeadline),
  index("case_org_assignee_idx").on(table.organizationId, table.assigneeId),
  index("case_org_created_idx").on(table.organizationId, table.createdAt),
]);

export const documents = mysqlTable("documents", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  caseId: int("caseId").notNull().references(() => cases.id),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  mimeType: varchar("mimeType", { length: 120 }).notNull(),
  fileSize: bigint("fileSize", { mode: "number" }).notNull(),
  storageKey: varchar("storageKey", { length: 512 }).notNull(),
  documentType: mysqlEnum("documentType", ["denial_letter", "payer_policy", "clinical_note", "eob", "claim_form", "supporting_evidence", "other"]).notNull().default("other"),
  processingStatus: mysqlEnum("processingStatus", ["queued", "processing", "ready", "failed", "review_required"]).notNull().default("queued"),
  checksum: varchar("checksum", { length: 128 }),
  uploadedById: int("uploadedById").notNull().references(() => users.id),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("document_case_idx").on(table.caseId), index("document_org_idx").on(table.organizationId)]);

export const extractedFacts = mysqlTable("extractedFacts", {
  id: int("id").autoincrement().primaryKey(),
  documentId: int("documentId").notNull().references(() => documents.id),
  caseId: int("caseId").notNull().references(() => cases.id),
  factType: varchar("factType", { length: 100 }).notNull(),
  value: text("value").notNull(),
  normalizedValue: text("normalizedValue"),
  confidence: decimal("confidence", { precision: 4, scale: 3 }).notNull(),
  sourcePage: int("sourcePage"),
  sourceTextReference: varchar("sourceTextReference", { length: 500 }),
  reviewStatus: mysqlEnum("reviewStatus", ["pending", "confirmed", "corrected", "rejected"]).notNull().default("pending"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("fact_case_idx").on(table.caseId), index("fact_document_idx").on(table.documentId)]);

export const payerRules = mysqlTable("payerRules", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").references(() => organizations.id),
  payerName: varchar("payerName", { length: 160 }).notNull(),
  state: varchar("state", { length: 4 }),
  serviceCategory: varchar("serviceCategory", { length: 160 }),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  structuredRequirements: json("structuredRequirements"),
  effectiveDate: timestamp("effectiveDate").notNull(),
  expirationDate: timestamp("expirationDate"),
  sourceUrl: varchar("sourceUrl", { length: 500 }),
  sourceDocumentId: int("sourceDocumentId").references(() => documents.id),
  version: int("version").notNull().default(1),
  verificationStatus: mysqlEnum("verificationStatus", ["draft", "reviewed", "verified", "expired"]).notNull().default("draft"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [index("payer_rule_lookup_idx").on(table.payerName, table.state, table.serviceCategory)]);

export const caseAnalyses = mysqlTable("caseAnalyses", {
  id: int("id").autoincrement().primaryKey(),
  caseId: int("caseId").notNull().references(() => cases.id),
  modelName: varchar("modelName", { length: 120 }).notNull(),
  promptVersion: varchar("promptVersion", { length: 64 }).notNull(),
  summary: text("summary").notNull(),
  denialClassification: varchar("denialClassification", { length: 255 }),
  missingInformation: json("missingInformation").notNull(),
  recommendedActions: json("recommendedActions").notNull(),
  confidence: decimal("confidence", { precision: 4, scale: 3 }).notNull(),
  sourceReferences: json("sourceReferences").notNull(),
  outputHash: varchar("outputHash", { length: 128 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("case_analysis_case_idx").on(table.caseId)]);

export const appealDrafts = mysqlTable("appealDrafts", {
  id: int("id").autoincrement().primaryKey(),
  caseId: int("caseId").notNull().references(() => cases.id),
  version: int("version").notNull(),
  content: text("content").notNull(),
  status: mysqlEnum("status", ["draft", "in_review", "approved", "rejected", "superseded"]).notNull().default("draft"),
  generatedByModel: varchar("generatedByModel", { length: 120 }),
  promptVersion: varchar("promptVersion", { length: 64 }),
  sourceReferences: json("sourceReferences").notNull(),
  approvedById: int("approvedById").references(() => users.id),
  approvedAt: timestamp("approvedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("appeal_draft_case_version_unique").on(table.caseId, table.version)]);

export const tasks = mysqlTable("tasks", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  caseId: int("caseId").notNull().references(() => cases.id),
  assignedToId: int("assignedToId").references(() => users.id),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  priority: mysqlEnum("priority", ["low", "normal", "high", "critical"]).notNull().default("normal"),
  dueDate: timestamp("dueDate"),
  status: mysqlEnum("status", ["open", "in_progress", "completed", "cancelled"]).notNull().default("open"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [index("task_org_status_idx").on(table.organizationId, table.status), index("task_case_idx").on(table.caseId)]);

export const timelineEvents = mysqlTable("timelineEvents", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  caseId: int("caseId").notNull().references(() => cases.id),
  eventType: varchar("eventType", { length: 100 }).notNull(),
  actorId: int("actorId").references(() => users.id),
  metadataJson: json("metadataJson"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("timeline_case_created_idx").on(table.caseId, table.createdAt)]);

export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  userId: int("userId").notNull().references(() => users.id),
  caseId: int("caseId").references(() => cases.id),
  type: varchar("type", { length: 100 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  readAt: timestamp("readAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("notification_user_unread_idx").on(table.userId, table.readAt)]);

export const auditLogs = mysqlTable("auditLogs", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  actorId: int("actorId").references(() => users.id),
  action: varchar("action", { length: 120 }).notNull(),
  entityType: varchar("entityType", { length: 100 }).notNull(),
  entityId: varchar("entityId", { length: 100 }).notNull(),
  metadataJson: json("metadataJson"),
  ipAddressHash: varchar("ipAddressHash", { length: 128 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("audit_org_created_idx").on(table.organizationId, table.createdAt)]);

export const simulatedSubmissions = mysqlTable("simulatedSubmissions", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  caseId: int("caseId").notNull().references(() => cases.id),
  appealDraftId: int("appealDraftId").notNull().references(() => appealDrafts.id),
  idempotencyKey: varchar("idempotencyKey", { length: 128 }).notNull(),
  status: mysqlEnum("status", ["simulated_accepted", "simulated_failed"]).notNull(),
  adapterName: varchar("adapterName", { length: 120 }).notNull().default("MockPayerSubmissionAdapter"),
  referenceNumber: varchar("referenceNumber", { length: 100 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [uniqueIndex("simulation_idempotency_unique").on(table.idempotencyKey), index("simulation_case_idx").on(table.caseId)]);

export const organizationPlans = mysqlTable("organizationPlans", {
  id: int("id").autoincrement().primaryKey(),
  organizationId: int("organizationId").notNull().references(() => organizations.id),
  planCode: varchar("planCode", { length: 64 }).notNull().default("starter"),
  monthlyCaseLimit: int("monthlyCaseLimit").notNull().default(100),
  aiUsageLimit: int("aiUsageLimit").notNull().default(500),
  storageLimitBytes: bigint("storageLimitBytes", { mode: "number" }).notNull().default(5368709120),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => [uniqueIndex("organization_plan_org_unique").on(table.organizationId)]);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
