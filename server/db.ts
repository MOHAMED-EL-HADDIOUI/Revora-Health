import { createHash } from "node:crypto";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { appealDrafts, auditLogs, caseAnalyses, cases, InsertUser, organizationInvitations, organizationMembers, organizationPlans, organizations, organizationTranslationOverrides, simulatedSubmissions, users } from "../drizzle/schema";
import { ENV } from './_core/env';
import { evaluateInvitation } from "./services/invitations";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function listActiveMemberships(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({ organization: organizations, membership: organizationMembers })
    .from(organizationMembers)
    .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
    .where(and(eq(organizationMembers.userId, userId), eq(organizationMembers.status, "active")));
}

export async function getActiveMembership(userId: number, organizationId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db
    .select({ organization: organizations, membership: organizationMembers })
    .from(organizationMembers)
    .innerJoin(organizations, eq(organizationMembers.organizationId, organizations.id))
    .where(and(eq(organizationMembers.userId, userId), eq(organizationMembers.organizationId, organizationId), eq(organizationMembers.status, "active")))
    .limit(1);
  return rows[0];
}

export async function createOrganizationForUser(input: { userId: number; name: string; slug: string; timezone: string }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  return db.transaction(async tx => {
    const organizationResult = await tx.insert(organizations).values({ name: input.name, slug: input.slug, timezone: input.timezone });
    const organizationId = Number(organizationResult[0].insertId);
    await tx.insert(organizationMembers).values({ organizationId, userId: input.userId, role: "owner", status: "active" });
    await tx.insert(organizationPlans).values({ organizationId, planCode: "starter" });
    await tx.insert(auditLogs).values({ organizationId, actorId: input.userId, action: "organization.created", entityType: "organization", entityId: String(organizationId), metadataJson: { slug: input.slug } });
    return { id: organizationId, name: input.name, slug: input.slug, timezone: input.timezone };
  });
}

export async function createAuditLog(input: { organizationId: number; actorId: number | null; action: string; entityType: string; entityId: string; metadata?: Record<string, unknown> }) {
  const db = await getDb();
  if (!db) return;
  await db.insert(auditLogs).values({
    organizationId: input.organizationId,
    actorId: input.actorId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    metadataJson: input.metadata,
  });
}

export type AuditLogFilters = {
  actorId?: number;
  action?: string;
  entityType?: string;
  createdFrom?: Date;
  createdTo?: Date;
  limit?: number;
  offset?: number;
};

export async function listAuditLogs(organizationId: number, options: AuditLogFilters | number = {}) {
  const db = await getDb();
  if (!db) return [];
  const filters = typeof options === "number" ? { limit: options } : options;
  const conditions = [eq(auditLogs.organizationId, organizationId)];
  if (filters.actorId) conditions.push(eq(auditLogs.actorId, filters.actorId));
  if (filters.action) conditions.push(eq(auditLogs.action, filters.action));
  if (filters.entityType) conditions.push(eq(auditLogs.entityType, filters.entityType));
  if (filters.createdFrom) conditions.push(gte(auditLogs.createdAt, filters.createdFrom));
  if (filters.createdTo) conditions.push(lte(auditLogs.createdAt, filters.createdTo));
  return db
    .select({ audit: auditLogs, actor: { id: users.id, name: users.name, email: users.email } })
    .from(auditLogs)
    .leftJoin(users, eq(auditLogs.actorId, users.id))
    .where(and(...conditions))
    .orderBy(desc(auditLogs.createdAt))
    .limit(Math.min(filters.limit ?? 50, 100))
    .offset(Math.max(filters.offset ?? 0, 0));
}

export async function listAuditActions(organizationId: number) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.selectDistinct({ action: auditLogs.action }).from(auditLogs).where(eq(auditLogs.organizationId, organizationId)).orderBy(auditLogs.action);
  return rows.map(row => row.action);
}

export async function getAppealDraftInOrganization(draftId: number, organizationId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db
    .select({ draft: appealDrafts, case: cases })
    .from(appealDrafts)
    .innerJoin(cases, eq(appealDrafts.caseId, cases.id))
    .where(and(eq(appealDrafts.id, draftId), eq(cases.organizationId, organizationId)))
    .limit(1);
  return rows[0];
}

export async function approveAppealDraft(input: { draftId: number; organizationId: number; approvedById: number }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const found = await getAppealDraftInOrganization(input.draftId, input.organizationId);
  if (!found) return undefined;
  await db.update(appealDrafts).set({ status: "approved", approvedById: input.approvedById, approvedAt: new Date() }).where(eq(appealDrafts.id, input.draftId));
  return getAppealDraftInOrganization(input.draftId, input.organizationId);
}

export async function listAppealDraftVersionsInOrganization(caseId: number, organizationId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({ draft: appealDrafts })
    .from(appealDrafts)
    .innerJoin(cases, eq(appealDrafts.caseId, cases.id))
    .where(and(eq(appealDrafts.caseId, caseId), eq(cases.organizationId, organizationId)))
    .orderBy(desc(appealDrafts.version));
}

export async function createAppealDraftVersion(input: { caseId: number; organizationId: number; content: string; sourceReferences: unknown; generatedByModel?: string; promptVersion?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const versions = await listAppealDraftVersionsInOrganization(input.caseId, input.organizationId);
  const nextVersion = (versions[0]?.draft.version ?? 0) + 1;
  const result = await db.insert(appealDrafts).values({
    caseId: input.caseId,
    version: nextVersion,
    content: input.content,
    status: "draft",
    sourceReferences: input.sourceReferences,
    generatedByModel: input.generatedByModel,
    promptVersion: input.promptVersion,
  });
  return { id: Number(result[0].insertId), version: nextVersion };
}

export async function updateOrganizationTimezone(input: { organizationId: number; timezone: string }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.update(organizations).set({ timezone: input.timezone }).where(eq(organizations.id, input.organizationId));
  return { organizationId: input.organizationId, timezone: input.timezone };
}

export async function listTranslationOverrides(organizationId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(organizationTranslationOverrides).where(eq(organizationTranslationOverrides.organizationId, organizationId)).orderBy(organizationTranslationOverrides.translationKey);
}

export async function upsertTranslationOverride(input: { organizationId: number; language: "fr" | "en" | "es"; translationKey: string; value: string; updatedById: number }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.insert(organizationTranslationOverrides).values(input).onDuplicateKeyUpdate({ set: { value: input.value, updatedById: input.updatedById } });
  return input;
}

export async function listOrganizationMembers(organizationId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ member: organizationMembers, user: users }).from(organizationMembers).innerJoin(users, eq(organizationMembers.userId, users.id)).where(eq(organizationMembers.organizationId, organizationId));
}

export async function listOrganizationInvitations(organizationId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: organizationInvitations.id,
    organizationId: organizationInvitations.organizationId,
    email: organizationInvitations.email,
    role: organizationInvitations.role,
    timezone: organizationInvitations.timezone,
    status: organizationInvitations.status,
    invitedById: organizationInvitations.invitedById,
    expiresAt: organizationInvitations.expiresAt,
    acceptedAt: organizationInvitations.acceptedAt,
    emailDeliveryStatus: organizationInvitations.emailDeliveryStatus,
    emailSentAt: organizationInvitations.emailSentAt,
    emailDeliveryError: organizationInvitations.emailDeliveryError,
    createdAt: organizationInvitations.createdAt,
  }).from(organizationInvitations).where(eq(organizationInvitations.organizationId, organizationId)).orderBy(desc(organizationInvitations.createdAt));
}

export async function createOrganizationInvitation(input: { organizationId: number; email: string; role: "admin" | "billing_specialist" | "clinical_reviewer" | "read_only_reviewer"; timezone?: string; invitedById: number; token: string; expiresAt: Date }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const result = await db.insert(organizationInvitations).values(input);
  return { id: Number(result[0].insertId), ...input, status: "pending" as const };
}

export async function recordInvitationEmailDelivery(input: { organizationId: number; invitationId: number; status: "sent" | "failed" | "not_configured"; error?: string }) {
  const db = await getDb();
  if (!db) return;
  await db.update(organizationInvitations).set({
    emailDeliveryStatus: input.status,
    emailSentAt: input.status === "sent" ? new Date() : null,
    emailDeliveryError: input.error?.slice(0, 500) ?? null,
  }).where(and(eq(organizationInvitations.id, input.invitationId), eq(organizationInvitations.organizationId, input.organizationId)));
}

export async function cancelOrganizationInvitation(input: { organizationId: number; invitationId: number }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  await db.update(organizationInvitations).set({ status: "cancelled" }).where(and(eq(organizationInvitations.id, input.invitationId), eq(organizationInvitations.organizationId, input.organizationId), eq(organizationInvitations.status, "pending")));
  return { ...input, status: "cancelled" as const };
}

export async function acceptOrganizationInvitation(input: { token: string; userId: number; userEmail: string; now?: Date }) {
  const db = await getDb();
  if (!db) throw new Error("Base de données indisponible");
  const now = input.now ?? new Date();
  return db.transaction(async tx => {
    const rows = await tx.select().from(organizationInvitations).where(eq(organizationInvitations.token, input.token)).limit(1);
    const invitation = rows[0];
    if (!invitation) return { status: "not_found" as const };
    const outcome = evaluateInvitation(invitation.status, invitation.expiresAt, invitation.email, input.userEmail, now);
    if (outcome === "email_mismatch" || outcome === "already_accepted" || outcome === "cancelled") return { status: outcome };
    if (outcome === "expired") {
      await tx.update(organizationInvitations).set({ status: "expired" }).where(eq(organizationInvitations.id, invitation.id));
      return { status: "expired" as const };
    }
    await tx.update(organizationInvitations).set({ status: "accepted", acceptedAt: now }).where(and(eq(organizationInvitations.id, invitation.id), eq(organizationInvitations.status, "pending")));
    await tx.insert(organizationMembers).values({ organizationId: invitation.organizationId, userId: input.userId, role: invitation.role, status: "active", timezone: invitation.timezone }).onDuplicateKeyUpdate({ set: { role: invitation.role, status: "active", timezone: invitation.timezone } });
    return { status: "accepted" as const, invitationId: invitation.id, organizationId: invitation.organizationId, role: invitation.role, timezone: invitation.timezone };
  });
}

export async function getCaseInOrganization(caseId: number, organizationId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(cases).where(and(eq(cases.id, caseId), eq(cases.organizationId, organizationId))).limit(1);
  return rows[0];
}

export async function getSimulatedSubmissionByIdempotencyKey(organizationId: number, idempotencyKey: string) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(simulatedSubmissions).where(and(eq(simulatedSubmissions.organizationId, organizationId), eq(simulatedSubmissions.idempotencyKey, idempotencyKey))).limit(1);
  return rows[0];
}

export async function recordSimulatedSubmission(input: { organizationId: number; caseId: number; appealDraftId: number; idempotencyKey: string; status: "simulated_accepted" | "simulated_failed"; adapterName: string; referenceNumber: string }) {
  const db = await getDb();
  if (!db) return undefined;
  try {
    const result = await db.insert(simulatedSubmissions).values(input);
    return { id: Number(result[0].insertId), ...input, persisted: true, replayed: false };
  } catch (error) {
    // Contrainte unique `simulation_idempotency_unique` (course concurrente) :
    // renvoyer l'enregistrement existant conserve l'idempotence.
    if (error instanceof Error && /duplicate/i.test(error.message)) {
      const existing = await getSimulatedSubmissionByIdempotencyKey(input.organizationId, input.idempotencyKey);
      if (existing && existing.appealDraftId === input.appealDraftId && existing.caseId === input.caseId) {
        return { id: existing.id, organizationId: existing.organizationId, caseId: existing.caseId, appealDraftId: existing.appealDraftId, idempotencyKey: existing.idempotencyKey, status: existing.status, adapterName: existing.adapterName, referenceNumber: existing.referenceNumber, persisted: true, replayed: true };
      }
    }
    throw error;
  }
}

export async function recordCaseAnalysis(input: { caseId: number; organizationId: number; modelName: string; promptVersion: string; analysis: { summary: string; denialClassification: string | null; missingInformation: string[]; recommendedActions: string[]; confidence: number; sourceReferences: unknown } }) {
  const db = await getDb();
  if (!db) return undefined;
  const storedCase = await getCaseInOrganization(input.caseId, input.organizationId);
  if (!storedCase) return undefined;
  const { summary, denialClassification, missingInformation, recommendedActions, confidence, sourceReferences } = input.analysis;
  const outputHash = createHash("sha256").update(JSON.stringify({ summary, denialClassification, missingInformation, recommendedActions, confidence, sourceReferences })).digest("hex");
  const result = await db.insert(caseAnalyses).values({
    caseId: input.caseId,
    modelName: input.modelName,
    promptVersion: input.promptVersion,
    summary,
    denialClassification: denialClassification ?? null,
    missingInformation,
    recommendedActions,
    confidence: String(confidence),
    sourceReferences,
    outputHash,
  });
  return { id: Number(result[0].insertId), outputHash };
}
