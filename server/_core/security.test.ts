import { describe, expect, it, vi } from "vitest";
import { applySecurityHeaders, createRateLimiter, enforceSameOriginForUnsafeRequests } from "./security";

function makeRequest(method: string, origin?: string, ip = "203.0.113.7") {
  return {
    method,
    ip,
    baseUrl: "/api/trpc",
    path: "/revora.documents.upload",
    protocol: "https",
    headers: { host: "revora.example" },
    get: (name: string) => name === "origin" ? origin : name === "host" ? "revora.example" : undefined,
  } as never;
}

function makeResponse() {
  const headers = new Map<string, string>();
  const response = {
    setHeader: vi.fn((name: string, value: string) => headers.set(name, value)),
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
  return { response: response as never, headers };
}

describe("protections HTTP", () => {
  it("définit les en-têtes de sécurité et HSTS pour une requête HTTPS de production", () => {
    const previousEnvironment = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    const { response, headers } = makeResponse();
    const next = vi.fn();

    applySecurityHeaders(makeRequest("GET"), response, next);

    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("Strict-Transport-Security")).toContain("max-age=31536000");
    expect(headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(headers.get("Content-Security-Policy")).toContain("script-src 'self'");
    expect(next).toHaveBeenCalledOnce();
    process.env.NODE_ENV = previousEnvironment;
  });

  it("refuse les écritures sans origine de même site tout en autorisant une requête de même origine", () => {
    const rejected = makeResponse();
    const accepted = makeResponse();
    const rejectNext = vi.fn();
    const acceptNext = vi.fn();

    enforceSameOriginForUnsafeRequests(makeRequest("POST"), rejected.response, rejectNext);
    enforceSameOriginForUnsafeRequests(makeRequest("POST", "https://revora.example"), accepted.response, acceptNext);

    expect(rejected.response.status).toHaveBeenCalledWith(403);
    expect(rejected.response.json).toHaveBeenCalledWith({ error: "Requête intersite refusée" });
    expect(rejectNext).not.toHaveBeenCalled();
    expect(acceptNext).toHaveBeenCalledOnce();
  });

  it("limite les demandes répétées et retourne Retry-After sans journaliser d’adresse IP", () => {
    const limit = createRateLimiter({ name: "test", windowMs: 60_000, maxRequests: 1 });
    const first = makeResponse();
    const second = makeResponse();
    const firstNext = vi.fn();
    const secondNext = vi.fn();

    limit(makeRequest("GET"), first.response, firstNext);
    limit(makeRequest("GET"), second.response, secondNext);

    expect(firstNext).toHaveBeenCalledOnce();
    expect(second.response.status).toHaveBeenCalledWith(429);
    expect(second.response.json).toHaveBeenCalledWith({ error: "Trop de requêtes. Réessayez ultérieurement." });
    expect(secondNext).not.toHaveBeenCalled();
  });

  it("la CSP de production n’autorise aucun script inline ('unsafe-inline' absent de script-src)", () => {
    const previousEnvironment = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    const { response, headers } = makeResponse();
    const next = vi.fn();

    applySecurityHeaders(makeRequest("GET"), response, next);

    const csp = headers.get("Content-Security-Policy") ?? "";
    const scriptSrc = csp.split(";").map(d => d.trim()).find(d => d.startsWith("script-src"));
    expect(scriptSrc).toBeDefined();
    expect(scriptSrc).not.toContain("unsafe-inline");
    process.env.NODE_ENV = previousEnvironment;
  });

  it("refuse un nouveau client quand la table du limiteur est pleine, sans écraser les entrées actives", () => {
    const limit = createRateLimiter({ name: "overflow", windowMs: 60_000, maxRequests: 5, maxEntries: 2 });
    const first = makeResponse();
    const second = makeResponse();
    const stranger = makeResponse();
    const firstNext = vi.fn();
    const secondNext = vi.fn();
    const strangerNext = vi.fn();

    limit(makeRequest("GET", undefined, "198.51.100.1"), first.response, firstNext);
    limit(makeRequest("GET", undefined, "198.51.100.2"), second.response, secondNext);
    limit(makeRequest("GET", undefined, "198.51.100.3"), stranger.response, strangerNext);

    // Table pleine : rejet fail-closed du nouveau client, sans l’enregistrer
    expect(stranger.response.status).toHaveBeenCalledWith(429);
    expect(strangerNext).not.toHaveBeenCalled();

    // Les entrées actives sont conservées : un client connu reste suivi et passe
    const ongoing = makeResponse();
    const ongoingNext = vi.fn();
    limit(makeRequest("GET", undefined, "198.51.100.1"), ongoing.response, ongoingNext);
    expect(ongoingNext).toHaveBeenCalledOnce();
    expect(ongoing.headers.get("RateLimit-Remaining")).toBe("3");
  });
});
