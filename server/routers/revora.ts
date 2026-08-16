import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { assertCaseTransition, caseStatusValues, documentInputSchema, hasPermission, organizationRoles, sourceReferenceSchema } from "../domain";
import { ai } from "../services/aiProvider";
import { demoCases, demoRules, demoTimeline } from "../../shared/revora";
import {
  approveAppealDraft,
  acceptOrganizationInvitation,
  createAuditLog,
  createAppealDraftVersion,
  createOrganizationForUser,
  createOrganizationInvitation,
  cancelOrganizationInvitation,
  getActiveMembership,
  getAppealDraftInOrganization,
  getSimulatedSubmissionByIdempotencyKey,
  listActiveMemberships,
  listOrganizationInvitations,
  listOrganizationMembers,
  listAppealDraftVersionsInOrganization,
  listAuditLogs,
  listAuditActions,
  listTranslationOverrides,
  recordInvitationEmailDelivery,
  recordCaseAnalysis,
  recordSimulatedSubmission,
  updateOrganizationTimezone,
  upsertTranslationOverride,
} from "../db";
import { storageGetSignedUrl, storagePut } from "../storage";
import { createTranslationExport } from "../services/translationExports";
import { createActivityExport } from "../services/activityExport";
import { sendOrganizationInvitationEmail } from "../services/invitationEmail";
import { publishOrganizationEvent } from "../services/realtime";
import { createDocumentReference, readDocumentReference } from "../services/documentAccess";
import { documentMimeTypes, validateDocumentMetadata, validateDocumentUpload } from "../services/documentSecurity";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";

const organizationIdSchema = z.number().int().positive();
const source = { documentId: "demo-denial-letter", page: 1, label: "Lettre de refus (démonstration)" };

function requestBaseUrl(_req: { headers: Record<string, string | string[] | undefined>; protocol?: string }) {
  // Invitation links must be built from a configured origin. Deriving them from
  // request headers trusts a client-controlled Host and enables phishing links.
  const configured = process.env.PUBLIC_APP_URL?.replace(/\/$/, "");
  if (!configured) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "PUBLIC_APP_URL doit être configuré pour générer des liens d'invitation.",
    });
  }
  return configured;
}

async function requireOrganization(userId: number, organizationId: number, permission: string) {
  const active = await getActiveMembership(userId, organizationId);
  if (!active) throw new TRPCError({ code: "FORBIDDEN", message: "Organisation inactive ou accès non autorisé." });
  if (!hasPermission(active.membership.role, permission)) throw new TRPCError({ code: "FORBIDDEN", message: "Autorisation insuffisante pour cette action." });
  return active;
}

export const revoraRouter = router({
  health: publicProcedure.query(() => ({ status: "ok", mode: "simulation", timestamp: new Date().toISOString() })),
  organizations: router({
    mine: protectedProcedure.query(({ ctx }) => listActiveMemberships(ctx.user.id)),
    create: protectedProcedure.input(z.object({ name: z.string().trim().min(3).max(180), slug: z.string().trim().regex(/^[a-z0-9-]{3,120}$/), timezone: z.string().min(3).max(64).default("America/New_York") })).mutation(({ ctx, input }) => createOrganizationForUser({ userId: ctx.user.id, ...input })),
    updateTimezone: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, timezone: z.string().min(3).max(64).refine(value => { try { Intl.DateTimeFormat(undefined, { timeZone: value }); return true; } catch { return false; } }, "Fuseau horaire IANA invalide.") })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "organization:manage");
      const updated = await updateOrganizationTimezone(input);
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "organization.timezone.updated", entityType: "organization", entityId: String(input.organizationId), metadata: { timezone: input.timezone } });
      return updated;
    }),
  }),
  translations: router({
    list: protectedProcedure.input(z.object({ organizationId: organizationIdSchema })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "translation:manage");
      return listTranslationOverrides(input.organizationId);
    }),
    save: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, language: z.enum(["fr", "en", "es"]), translationKey: z.string().trim().min(2).max(180), value: z.string().trim().min(1).max(2_000) })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "translation:manage");
      const saved = await upsertTranslationOverride({ ...input, updatedById: ctx.user.id });
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "translation.override.saved", entityType: "translation_override", entityId: `${input.language}:${input.translationKey}`, metadata: { language: input.language, translationKey: input.translationKey } });
      publishOrganizationEvent({ type: "translation.updated", organizationId: input.organizationId, payload: { language: input.language, translationKey: input.translationKey, updatedById: ctx.user.id }, occurredAt: new Date().toISOString() });
      return saved;
    }),
    export: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, format: z.enum(["csv", "json"]) })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "translation:manage");
      const records = await listTranslationOverrides(input.organizationId);
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "translation.exported", entityType: "translation_override", entityId: input.format, metadata: { count: records.length } });
      return createTranslationExport(input.organizationId, input.format, records);
    }),
  }),
  members: router({
    list: protectedProcedure.input(z.object({ organizationId: organizationIdSchema })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "member:manage");
      return { members: await listOrganizationMembers(input.organizationId), invitations: await listOrganizationInvitations(input.organizationId) };
    }),
    invite: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, email: z.string().email(), role: z.enum(["admin", "billing_specialist", "clinical_reviewer", "read_only_reviewer"]), timezone: z.string().min(3).max(64).optional() })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "member:manage");
      if (input.timezone) try { Intl.DateTimeFormat(undefined, { timeZone: input.timezone }); } catch { throw new TRPCError({ code: "BAD_REQUEST", message: "Fuseau horaire IANA invalide." }); }
      const invitation = await createOrganizationInvitation({ ...input, invitedById: ctx.user.id, token: crypto.randomUUID().replaceAll("-", ""), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) });
      const acceptUrl = `${requestBaseUrl(ctx.req)}/accept-invitation?token=${encodeURIComponent(invitation.token)}`;
      const delivery = await sendOrganizationInvitationEmail({ recipientEmail: input.email, organizationName: (await getActiveMembership(ctx.user.id, input.organizationId))?.organization.name ?? "votre organisation", inviterName: ctx.user.name ?? ctx.user.email ?? "Un administrateur", role: input.role, expiresAt: invitation.expiresAt, acceptUrl });
      await recordInvitationEmailDelivery({ organizationId: input.organizationId, invitationId: invitation.id, status: delivery.status, error: delivery.error });
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "member.invited", entityType: "invitation", entityId: String(invitation.id), metadata: { role: input.role, timezone: input.timezone, emailDeliveryStatus: delivery.status, providerMessageId: delivery.providerMessageId } });
      return { id: invitation.id, email: invitation.email, role: invitation.role, timezone: invitation.timezone, status: invitation.status, expiresAt: invitation.expiresAt, emailDeliveryStatus: delivery.status, acceptUrl };
    }),
    cancelInvitation: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, invitationId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "member:manage");
      const cancelled = await cancelOrganizationInvitation(input);
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "member.invitation.cancelled", entityType: "invitation", entityId: String(input.invitationId) });
      return cancelled;
    }),
    acceptInvitation: protectedProcedure.input(z.object({ token: z.string().trim().min(32).max(96) })).mutation(async ({ ctx, input }) => {
      if (!ctx.user.email) throw new TRPCError({ code: "BAD_REQUEST", message: "Une adresse e-mail vérifiée est requise pour accepter une invitation." });
      const accepted = await acceptOrganizationInvitation({ token: input.token, userId: ctx.user.id, userEmail: ctx.user.email });
      if (accepted.status === "not_found") throw new TRPCError({ code: "NOT_FOUND", message: "Invitation introuvable." });
      if (accepted.status === "email_mismatch") throw new TRPCError({ code: "FORBIDDEN", message: "Cette invitation appartient à une autre adresse e-mail." });
      if (accepted.status !== "accepted") throw new TRPCError({ code: "BAD_REQUEST", message: accepted.status === "expired" ? "Cette invitation a expiré." : "Cette invitation n’est plus disponible." });
      await createAuditLog({ organizationId: accepted.organizationId, actorId: ctx.user.id, action: "member.invitation.accepted", entityType: "invitation", entityId: String(accepted.invitationId), metadata: { role: accepted.role, timezone: accepted.timezone } });
      return accepted;
    }),
  }),
  workspace: protectedProcedure.input(z.object({ organizationId: organizationIdSchema })).query(async ({ ctx, input }) => {
    const membership = await requireOrganization(ctx.user.id, input.organizationId, "case:read");
    return { organization: { id: membership.organization.id, name: membership.organization.name, role: membership.membership.role, mode: "Simulation" }, cases: demoCases, rules: demoRules, recentActivity: demoTimeline };
  }),
  cases: router({
    list: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, query: z.string().max(120).optional(), status: z.enum(caseStatusValues).optional() })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:read");
      const term = input.query?.toLowerCase().trim();
      return demoCases.filter(item => (!term || [item.reference, item.patientReference, item.payer, item.denialReason].join(" ").toLowerCase().includes(term)) && (!input.status || item.status === input.status));
    }),
    transition: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, caseId: z.string().min(1), from: z.enum(caseStatusValues), to: z.enum(caseStatusValues) })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:write");
      assertCaseTransition(input.from, input.to);
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "case.status.changed", entityType: "case", entityId: input.caseId, metadata: { from: input.from, to: input.to } });
      return { caseId: input.caseId, status: input.to, audit: { action: "case.status.changed", recordedAt: new Date().toISOString() } };
    }),
  }),
  tasks: router({
    list: protectedProcedure.input(z.object({ organizationId: organizationIdSchema })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:read");
      return demoCases.filter(item => !["closed", "approved"].includes(item.status)).slice(0, 6).map(item => ({ id: `task-${item.id}`, caseReference: item.reference, title: `Revoir ${item.denialReason.toLowerCase()}`, dueDate: item.deadline, priority: item.priority, assignee: item.assignee }));
    }),
    evaluateEscalations: protectedProcedure.input(z.object({ organizationId: organizationIdSchema })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:read");
      const now = new Date();
      return demoCases.map(item => {
        const due = new Date(item.deadline).getTime();
        const hoursRemaining = Math.round((due - now.getTime()) / 3_600_000);
        const level = hoursRemaining < 0 ? "overdue" : hoursRemaining <= 24 ? "urgent" : hoursRemaining <= 168 ? "due_soon" : "normal";
        return { caseReference: item.reference, level, hoursRemaining, action: level === "overdue" ? "Escalade proposée" : level === "urgent" ? "Rappel prioritaire proposé" : "Surveillance" };
      }).filter(item => item.level !== "normal");
    }),
  }),
  rules: router({
    list: protectedProcedure.input(z.object({ organizationId: organizationIdSchema })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "rule:read");
      return demoRules;
    }),
  }),
  documents: router({
    validate: protectedProcedure.input(documentInputSchema.extend({ organizationId: organizationIdSchema })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:write");
      validateDocumentMetadata(input.fileName, input.mimeType, input.fileSize);
      return { ...input, accepted: true, processingStatus: "queued", securityNotice: "Le fichier devra être transmis au stockage d’objets via un lien signé côté serveur." };
    }),
    classifyMock: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, fileName: z.string().min(1).max(255) })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:read");
      return ai.classifyDocument(input.fileName, source);
    }),
    extractFactsMock: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, fileName: z.string().min(1).max(255), facts: z.array(z.object({ label: z.string().min(1).max(240), value: z.string().min(1).max(2_000), source: sourceReferenceSchema.optional() })).max(50).optional() })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:read");
      const documentSource = { documentId: input.fileName.slice(0, 200), page: 1, label: input.fileName.slice(0, 240) };
      const facts = input.facts?.length
        ? input.facts.map(fact => ({ label: fact.label, value: fact.value, source: fact.source ?? documentSource }))
        : [{ label: "Document téléversé", value: input.fileName, source: documentSource }];
      return ai.extractCaseFacts(facts);
    }),
    upload: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, caseReference: z.string().regex(/^RV-\d{4}$/), fileName: z.string().min(1).max(255), mimeType: z.enum(documentMimeTypes), base64: z.string().min(4).max(28_000_000) })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:write");
      const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
      const bytes = validateDocumentUpload({ ...input, fileName: safeName });
      const stored = await storagePut(`revora/org-${input.organizationId}/user-${ctx.user.id}/${input.caseReference}/${safeName}`, bytes, input.mimeType);
      const documentReference = await createDocumentReference(input.organizationId, stored.key);
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "document.uploaded", entityType: "document", entityId: safeName, metadata: { fileName: safeName, fileSize: bytes.length } });
      return { document: { fileName: safeName, documentReference, processingStatus: "queued" as const }, securityNotice: "L’accès au document nécessite une URL temporaire obtenue après autorisation de l’organisation." };
    }),
    temporaryAccess: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, documentReference: z.string().min(80).max(4_096) })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:read");
      let documentReference: { organizationId: number; storageKey: string };
      try { documentReference = await readDocumentReference(input.documentReference); } catch { throw new TRPCError({ code: "BAD_REQUEST", message: "Référence de document invalide ou expirée." }); }
      if (documentReference.organizationId !== input.organizationId || !documentReference.storageKey.startsWith(`revora/org-${input.organizationId}/`)) throw new TRPCError({ code: "FORBIDDEN", message: "Le document ne relève pas de l’organisation active." });
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "document.access.requested", entityType: "document", entityId: "temporary-link" });
      return { url: await storageGetSignedUrl(documentReference.storageKey), expires: "Géré par le fournisseur de stockage" };
    }),
  }),
  ai: router({
    analyzeMock: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, payer: z.string().min(1), denialReason: z.string().nullable() })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:write");
      return ai.analyzeDenial({ payer: input.payer, reason: input.denialReason, sources: [source] });
    }),
    draftMock: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, payer: z.string().min(1), caseReference: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:write");
      return ai.draftAppeal({ payer: input.payer, caseReference: input.caseReference, sources: [source], approvedFacts: [{ label: "Référence dossier", value: input.caseReference, source }] });
    }),
  }),
  appeals: router({
    listVersions: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, caseId: z.number().int().positive() })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:read");
      return listAppealDraftVersionsInOrganization(input.caseId, input.organizationId);
    }),
    createMockVersion: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, caseId: z.number().int().positive(), payer: z.string().min(1), caseReference: z.string().min(1) })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:write");
      const generated = ai.draftAppeal({ payer: input.payer, caseReference: input.caseReference, sources: [source], approvedFacts: [{ label: "Référence dossier", value: input.caseReference, source }] });
      const version = await createAppealDraftVersion({ caseId: input.caseId, organizationId: input.organizationId, content: generated.content, sourceReferences: generated.sourceReferences, generatedByModel: generated.generatedByModel, promptVersion: generated.promptVersion });
      await recordCaseAnalysis({ caseId: input.caseId, organizationId: input.organizationId, modelName: generated.generatedByModel, promptVersion: generated.promptVersion, analysis: { summary: `Projet de recours simulé pour le dossier ${input.caseReference}`, denialClassification: null, missingInformation: [], recommendedActions: generated.warnings, confidence: 0.8, sourceReferences: generated.sourceReferences } });
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "appeal.version.created", entityType: "appeal_draft", entityId: String(version.id), metadata: { caseId: input.caseId, version: version.version } });
      return { ...version, draft: generated };
    }),
    approve: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, draftId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:approve");
      const approved = await approveAppealDraft({ draftId: input.draftId, organizationId: input.organizationId, approvedById: ctx.user.id });
      if (!approved) throw new TRPCError({ code: "NOT_FOUND", message: "Brouillon introuvable dans l’organisation active." });
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "appeal.approved", entityType: "appeal_draft", entityId: String(input.draftId) });
      return { draftId: input.draftId, status: "approved", approvedAt: approved.draft.approvedAt };
    }),
    submitSimulation: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, draftId: z.number().int().positive(), idempotencyKey: z.string().uuid() })).mutation(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "case:submit");
      const stored = await getAppealDraftInOrganization(input.draftId, input.organizationId);
      if (!stored || stored.draft.status !== "approved" || !stored.draft.approvedById) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Un brouillon approuvé en base est obligatoire avant toute soumission simulée." });
      const existing = await getSimulatedSubmissionByIdempotencyKey(input.organizationId, input.idempotencyKey);
      if (existing) {
        if (existing.appealDraftId !== input.draftId) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Cette clé d'idempotence a déjà été utilisée pour un autre brouillon." });
        return { draftId: input.draftId, status: existing.status, referenceNumber: existing.referenceNumber, adapter: existing.adapterName, mode: "simulation", replayed: true };
      }
      const referenceNumber = `SIM-${input.idempotencyKey.slice(0, 8).toUpperCase()}`;
      const recorded = await recordSimulatedSubmission({ organizationId: input.organizationId, caseId: stored.draft.caseId, appealDraftId: input.draftId, idempotencyKey: input.idempotencyKey, status: "simulated_accepted", adapterName: "MockPayerSubmissionAdapter", referenceNumber });
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "appeal.simulation.submitted", entityType: "appeal_draft", entityId: String(input.draftId), metadata: { idempotencyKey: input.idempotencyKey, referenceNumber, persisted: recorded?.persisted ?? false } });
      return { draftId: input.draftId, status: "simulated_accepted", referenceNumber, adapter: "MockPayerSubmissionAdapter", mode: "simulation", replayed: false };
    }),
  }),
  audit: router({
    list: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, actorId: z.number().int().positive().optional(), action: z.string().trim().min(1).max(120).optional(), entityType: z.string().trim().min(1).max(100).optional(), createdFrom: z.coerce.date().optional(), createdTo: z.coerce.date().optional(), limit: z.number().int().min(1).max(100).default(25), offset: z.number().int().min(0).default(0) })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "audit:read");
      const rows = await listAuditLogs(input.organizationId, input);
      return { items: rows, nextOffset: rows.length === input.limit ? input.offset + rows.length : null };
    }),
    filterOptions: protectedProcedure.input(z.object({ organizationId: organizationIdSchema })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "audit:read");
      return { actions: await listAuditActions(input.organizationId), members: await listOrganizationMembers(input.organizationId) };
    }),
    export: protectedProcedure.input(z.object({ organizationId: organizationIdSchema, actorId: z.number().int().positive().optional(), action: z.string().trim().min(1).max(120).optional(), entityType: z.string().trim().min(1).max(100).optional(), createdFrom: z.coerce.date().optional(), createdTo: z.coerce.date().optional() })).query(async ({ ctx, input }) => {
      await requireOrganization(ctx.user.id, input.organizationId, "audit:read");
      const rows = await listAuditLogs(input.organizationId, { ...input, limit: 100 });
      await createAuditLog({ organizationId: input.organizationId, actorId: ctx.user.id, action: "audit.exported", entityType: "audit_log", entityId: "csv", metadata: { count: rows.length } });
      return createActivityExport(input.organizationId, rows);
    }),
  }),
});
