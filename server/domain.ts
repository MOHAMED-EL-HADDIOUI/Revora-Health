import { z } from "zod";
import { documentMimeTypes, MAX_DOCUMENT_BYTES } from "./services/documentSecurity";

export const organizationRoles = ["owner", "admin", "billing_specialist", "clinical_reviewer", "read_only_reviewer"] as const;
export type OrganizationRole = (typeof organizationRoles)[number];
export const caseStatusValues = ["intake", "needs_information", "under_analysis", "drafting_appeal", "awaiting_clinical_review", "awaiting_approval", "ready_for_submission", "submitted", "payer_response_pending", "additional_information_requested", "approved", "partially_approved", "denied", "closed", "escalated"] as const;
export type CaseStatus = (typeof caseStatusValues)[number];

const statusGraph: Record<CaseStatus, CaseStatus[]> = {
  intake: ["needs_information", "under_analysis", "closed"],
  needs_information: ["under_analysis", "escalated", "closed"],
  under_analysis: ["drafting_appeal", "needs_information", "escalated", "closed"],
  drafting_appeal: ["awaiting_clinical_review", "awaiting_approval", "needs_information", "escalated"],
  awaiting_clinical_review: ["drafting_appeal", "awaiting_approval", "needs_information", "escalated"],
  awaiting_approval: ["drafting_appeal", "ready_for_submission", "escalated"],
  ready_for_submission: ["submitted", "drafting_appeal", "escalated"],
  submitted: ["payer_response_pending", "additional_information_requested", "approved", "partially_approved", "denied"],
  payer_response_pending: ["additional_information_requested", "approved", "partially_approved", "denied", "escalated"],
  additional_information_requested: ["under_analysis", "drafting_appeal", "escalated", "closed"],
  approved: ["closed"],
  partially_approved: ["closed", "drafting_appeal"],
  denied: ["drafting_appeal", "closed", "escalated"],
  closed: [],
  escalated: ["under_analysis", "drafting_appeal", "awaiting_clinical_review", "closed"],
};

export function canTransitionCase(current: CaseStatus, next: CaseStatus) {
  return statusGraph[current].includes(next);
}

export function assertCaseTransition(current: CaseStatus, next: CaseStatus) {
  if (!canTransitionCase(current, next)) {
    throw new Error(`Invalid case status transition: ${current} → ${next}`);
  }
}

export function deadlineUrgency(deadline: Date | null, now = new Date()): "normal" | "due_soon" | "urgent" | "overdue" {
  if (!deadline) return "normal";
  const deltaMs = deadline.getTime() - now.getTime();
  if (deltaMs < 0) return "overdue";
  const hours = deltaMs / (1000 * 60 * 60);
  if (hours <= 24) return "urgent";
  if (hours <= 7 * 24) return "due_soon";
  return "normal";
}

const permissions: Record<OrganizationRole, string[]> = {
  owner: ["case:read", "case:write", "case:approve", "case:submit", "member:manage", "organization:manage", "translation:manage", "rule:read", "rule:manage", "audit:read"],
  admin: ["case:read", "case:write", "case:approve", "case:submit", "member:manage", "organization:manage", "translation:manage", "rule:read", "rule:manage", "audit:read"],
  billing_specialist: ["case:read", "case:write", "case:submit", "rule:read"],
  clinical_reviewer: ["case:read", "case:write", "case:approve", "rule:read"],
  read_only_reviewer: ["case:read", "rule:read"],
};

export function hasPermission(role: OrganizationRole, permission: string) {
  return permissions[role].includes(permission);
}

export const documentInputSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.enum(documentMimeTypes),
  fileSize: z.number().int().positive().max(MAX_DOCUMENT_BYTES),
});

export const sourceReferenceSchema = z.object({
  documentId: z.string().min(1),
  page: z.number().int().positive().nullable(),
  label: z.string().min(1).max(240),
});
