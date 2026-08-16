import { describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const mocks = vi.hoisted(() => ({
  getActiveMembership: vi.fn(),
  getAppealDraftInOrganization: vi.fn(),
  createAuditLog: vi.fn(),
  listAuditLogs: vi.fn(),
}));

vi.mock("./db", () => ({
  getActiveMembership: mocks.getActiveMembership,
  getAppealDraftInOrganization: mocks.getAppealDraftInOrganization,
  createAuditLog: mocks.createAuditLog,
  approveAppealDraft: vi.fn(),
  createAppealDraftVersion: vi.fn(),
  createOrganizationForUser: vi.fn(),
  listActiveMemberships: vi.fn(),
  listAppealDraftVersionsInOrganization: vi.fn(),
  listAuditLogs: mocks.listAuditLogs,
  listAuditActions: vi.fn(),
  listOrganizationMembers: vi.fn(),
}));

import { revoraRouter } from "./routers/revora";

function context(): TrpcContext {
  return {
    user: { id: 31, openId: "reviewer", email: "reviewer@example.test", name: "Reviewer", loginMethod: "oauth", role: "user", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function membership(role: "owner" | "read_only_reviewer") {
  return { organization: { id: 7, name: "Test org", slug: "test-org", timezone: "UTC", retentionDays: 2555, createdAt: new Date(), updatedAt: new Date() }, membership: { id: 4, organizationId: 7, userId: 31, role, status: "active", createdAt: new Date() } };
}

describe("isolation Revora par organisation et approbation", () => {
  it("refuse une mutation à un rôle lecture seule, même si la requête est authentifiée", async () => {
    mocks.getActiveMembership.mockResolvedValue(membership("read_only_reviewer"));
    const caller = revoraRouter.createCaller(context());
    await expect(caller.cases.transition({ organizationId: 7, caseId: "case-1", from: "intake", to: "under_analysis" })).rejects.toThrow("Autorisation insuffisante");
  });

  it("bloque une soumission sans brouillon approuvé persisté", async () => {
    mocks.getActiveMembership.mockResolvedValue(membership("owner"));
    mocks.getAppealDraftInOrganization.mockResolvedValue({ draft: { id: 9, status: "draft", approvedById: null }, case: { id: 4, organizationId: 7 } });
    const caller = revoraRouter.createCaller(context());
    await expect(caller.appeals.submitSimulation({ organizationId: 7, draftId: 9, idempotencyKey: "16597b34-a1b3-4ea6-9351-b40154aee660" })).rejects.toThrow("brouillon approuvé");
  });

  it("refuse le registre d’activité d’une organisation sans appartenance active", async () => {
    mocks.getActiveMembership.mockResolvedValue(undefined);
    const caller = revoraRouter.createCaller(context());
    await expect(caller.audit.list({ organizationId: 8, limit: 15, offset: 0 })).rejects.toThrow("Organisation inactive ou accès non autorisé");
    expect(mocks.listAuditLogs).not.toHaveBeenCalled();
  });
});
