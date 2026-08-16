import type { NextFunction, Request, Response } from "express";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

type RateLimitOptions = {
  name: string;
  windowMs: number;
  maxRequests: number;
  maxEntries?: number;
};

type RateLimitEntry = { count: number; resetsAt: number };

function requestOrigin(req: Request) {
  const forwardedProtocol = req.headers["x-forwarded-proto"];
  const protocol = (Array.isArray(forwardedProtocol) ? forwardedProtocol[0] : forwardedProtocol?.split(",")[0])?.trim() || req.protocol;
  const host = req.get("host");
  return host ? `${protocol}://${host}` : null;
}

function isSecureRequest(req: Request) {
  return requestOrigin(req)?.startsWith("https://") ?? false;
}

function securityLog(event: string, properties: Record<string, string | number>) {
  console.warn(JSON.stringify({ event, ...properties, occurredAt: new Date().toISOString() }));
}

export function createRateLimiter(options: RateLimitOptions) {
  const entries = new Map<string, RateLimitEntry>();
  const maxEntries = options.maxEntries ?? 10_000;

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${options.name}:${req.ip}`;
    const current = entries.get(key);
    const entry = !current || current.resetsAt <= now
      ? { count: 1, resetsAt: now + options.windowMs }
      : { count: current.count + 1, resetsAt: current.resetsAt };

    if (!current && entries.size >= maxEntries) {
      // Map preserves insertion order — scan from the oldest looking for an
      // expired entry to reuse. Never evict a live entry: doing so would let an
      // attacker flush other clients' counters (or their own) by flooding new keys.
      const expired = Array.from(entries.entries()).find(([, value]) => value.resetsAt <= now)?.[0];
      if (!expired) {
        securityLog("security.rate_limit_overflow", { limiter: options.name, route: req.baseUrl || req.path });
        res.setHeader("Retry-After", String(Math.ceil(options.windowMs / 1_000)));
        res.status(429).json({ error: "Trop de requêtes. Réessayez ultérieurement." });
        return;
      }
      entries.delete(expired);
    }

    entries.set(key, entry);
    const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetsAt - now) / 1_000));
    res.setHeader("RateLimit-Limit", String(options.maxRequests));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, options.maxRequests - entry.count)));
    res.setHeader("RateLimit-Reset", String(Math.ceil(entry.resetsAt / 1_000)));
    if (entry.count <= options.maxRequests) return next();

    res.setHeader("Retry-After", String(retryAfterSeconds));
    securityLog("security.rate_limit_blocked", { limiter: options.name, method: req.method, route: req.baseUrl || req.path });
    res.status(429).json({ error: "Trop de requêtes. Réessayez ultérieurement." });
  };
}

export function applySecurityHeaders(req: Request, res: Response, next: NextFunction) {
  const development = process.env.NODE_ENV === "development";
  const connectSources = development ? "'self' https: wss: ws:" : "'self' https:";
  const scriptSources = development ? "'self' 'unsafe-inline'" : "'self'";
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    `script-src ${scriptSources}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    `connect-src ${connectSources}`,
  ];
  if (!development) directives.push("upgrade-insecure-requests");

  res.setHeader("Content-Security-Policy", directives.join("; "));
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  if (!development && isSecureRequest(req)) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
}

export function enforceSameOriginForUnsafeRequests(req: Request, res: Response, next: NextFunction) {
  if (!UNSAFE_METHODS.has(req.method)) return next();
  const origin = req.get("origin");
  const expectedOrigin = requestOrigin(req);
  if (!origin || !expectedOrigin || origin !== expectedOrigin) {
    securityLog("security.csrf_blocked", { method: req.method, route: req.baseUrl || req.path });
    res.status(403).json({ error: "Requête intersite refusée" });
    return;
  }
  next();
}
