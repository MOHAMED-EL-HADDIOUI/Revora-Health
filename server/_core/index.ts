import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { registerRealtimeRoutes } from "../services/realtime";
import { applySecurityHeaders, createRateLimiter, enforceSameOriginForUnsafeRequests } from "./security";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");
  // Number of trusted reverse-proxy hops in front of the app. Default 1 (a single
  // load balancer/proxy). Set TRUST_PROXY_HOPS=0 when the app is exposed directly,
  // so client addresses and req.protocol cannot be spoofed via X-Forwarded-* headers.
  const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 1);
  app.set("trust proxy", Number.isInteger(trustProxyHops) && trustProxyHops >= 0 ? trustProxyHops : false);
  const server = createServer(app);
  app.use(applySecurityHeaders);
  app.use(enforceSameOriginForUnsafeRequests);
  // Default JSON payloads are small; keep the global limit tight against memory abuse.
  app.use(express.json({ limit: "2mb" }));
  // Only the document upload procedure accepts large base64 files: a 20 MiB file is
  // accepted after base64 encoding, with a narrow margin for its JSON envelope.
  app.use("/api/trpc/revora.documents.upload", express.json({ limit: "30mb" }));
  app.use(express.urlencoded({ limit: "1mb", extended: false }));
  app.use("/api/oauth", createRateLimiter({ name: "oauth", windowMs: 10 * 60 * 1_000, maxRequests: 30 }));
  app.use("/api/events", createRateLimiter({ name: "events", windowMs: 60 * 1_000, maxRequests: 60 }));
  app.use("/api/trpc", createRateLimiter({ name: "trpc", windowMs: 60 * 1_000, maxRequests: 120 }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);
  registerRealtimeRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
