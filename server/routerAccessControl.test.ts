// Regression guard for the access-control invariant: no procedure may be reachable
// without the right gate. Static checks walk the router tree; runtime probes verify
// the gates actually reject. If you intentionally add a public procedure, extend
// PUBLIC_PATHS with a one-line justification reviewed in the security audit.
import { describe, expect, it } from "vitest";
import { adminProcedure, router } from "./_core/trpc";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AnyProcedure = {
  _def: {
    middlewares?: Array<(...args: unknown[]) => unknown>;
    resolver?: unknown;
  };
};

type RouterDef = {
  procedures?: Record<string, AnyProcedure>;
  record?: Record<string, AnyProcedure>;
};

// Reviewed public surface: liveness probes and session introspection only.
// auth.me returns ctx.user (null when anonymous); auth.logout only clears a cookie.
const PUBLIC_PATHS = new Set(["system.health", "auth.me", "auth.logout", "revora.health"]);

// Reviewed revora procedures that operate on the user's own scope instead of an
// organization: mine lists the caller's memberships, create provisions an org for
// the caller, acceptInvitation consumes a token bound to the caller's e-mail.
// None of them accept an organizationId input.
const USER_SCOPED_PATHS = new Set([
  "revora.organizations.mine",
  "revora.organizations.create",
  "revora.members.acceptInvitation",
]);

// tRPC v11 stores every procedure in one FLAT map keyed by dot-joined paths.
function allProcedures(): Map<string, AnyProcedure> {
  const def = (appRouter as unknown as { _def: RouterDef })._def;
  const record = def.procedures ?? def.record;
  if (!record) throw new Error("Impossible de lire la table des procédures du routeur.");
  return new Map(Object.entries(record));
}

function middlewareSources(procedure: AnyProcedure): string[] {
  return (procedure._def.middlewares ?? []).map(middleware => String(middleware));
}

// The session/admin gates are anonymous middlewares whose body throws a TRPCError;
// tRPC additionally injects inputValidatorMiddleware (.input) and resolveMiddleware
// (always), which are not authorization gates — match on the thrown codes instead.
function hasSessionGate(procedure: AnyProcedure): boolean {
  return middlewareSources(procedure).some(source => source.includes("UNAUTHORIZED") || source.includes("FORBIDDEN"));
}

function hasAdminGate(procedure: AnyProcedure): boolean {
  return middlewareSources(procedure).some(source => source.includes("FORBIDDEN"));
}

function resolverSource(procedure: AnyProcedure): string {
  const resolver = procedure._def.resolver;
  return typeof resolver === "function" ? (resolver as () => unknown).toString() : "";
}

const anonymousCtx = {
  user: null,
  req: { protocol: "https", headers: {} },
  res: {},
} as unknown as TrpcContext;

const basicUserCtx = {
  ...anonymousCtx,
  user: { id: 31, role: "user" },
} as unknown as TrpcContext;

describe("contrôle d'accès du routeur", () => {
  it("aucune procédure n'est publique sans figurer dans la liste revue", () => {
    const procedures = allProcedures();
    expect(procedures.size).toBeGreaterThan(0);

    const unexpectedPublic = [...procedures.entries()]
      .filter(([, procedure]) => !hasSessionGate(procedure))
      .map(([path]) => path);
    expect(new Set(unexpectedPublic)).toEqual(PUBLIC_PATHS);
  });

  it("chaque procédure revora (hors health) exige une session puis requireOrganization", () => {
    const procedures = allProcedures();

    for (const [path, procedure] of procedures) {
      if (!path.startsWith("revora.") || path === "revora.health") continue;
      expect(hasSessionGate(procedure), `${path} doit exiger une session`).toBe(true);
      if (USER_SCOPED_PATHS.has(path)) continue;
      expect(resolverSource(procedure), `${path} doit appeler requireOrganization`).toContain("requireOrganization");
    }
  });

  it("system.notifyOwner est réservé aux administrateurs", () => {
    const procedure = allProcedures().get("system.notifyOwner");
    expect(procedure).toBeDefined();
    expect(hasAdminGate(procedure!)).toBe(true);
    expect(resolverSource(procedure!)).toContain("notifyOwner");
  });

  it("une procédure revora rejette une session anonyme à l'exécution", async () => {
    const caller = appRouter.createCaller(anonymousCtx);
    await expect(caller.revora.organizations.mine()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("adminProcedure rejette un utilisateur non administrateur à l'exécution", async () => {
    const probe = router({ ping: adminProcedure.query(() => "pong") });
    const caller = probe.createCaller(basicUserCtx);
    await expect(caller.ping()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
