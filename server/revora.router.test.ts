import { describe, expect, it } from "vitest";
import { revoraRouter } from "./routers/revora";
import type { TrpcContext } from "./_core/context";

function mockContext(): TrpcContext {
  return {
    user: { id: 1, openId: "demo-owner", email: "owner@example.test", name: "Demo Owner", loginMethod: "oauth", role: "admin", createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("contrats tRPC Revora", () => {
  it("rejette les métadonnées documentaires non prises en charge", async () => {
    const caller = revoraRouter.createCaller(mockContext());
    await expect(caller.documents.validate({ organizationId: 1, fileName: "unsafe.exe", mimeType: "application/x-msdownload" as never, fileSize: 22 })).rejects.toThrow();
  });

  it("interdit toute soumission lorsque le brouillon n’est pas explicitement approuvé", async () => {
    const caller = revoraRouter.createCaller(mockContext());
    await expect(caller.appeals.submitSimulation({ organizationId: 1, draftId: -1, idempotencyKey: "16597b34-a1b3-4ea6-9351-b40154aee660" })).rejects.toThrow();
  });
});
