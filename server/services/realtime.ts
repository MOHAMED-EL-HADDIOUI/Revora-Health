import type { Express, Request, Response } from "express";
import { EventEmitter } from "node:events";
import { getActiveMembership } from "../db";
import { sdk } from "../_core/sdk";

export type OrganizationEvent = {
  type: "translation.updated";
  organizationId: number;
  payload: { language: "fr" | "en" | "es"; translationKey: string; updatedById: number };
  occurredAt: string;
};

const organizationEvents = new EventEmitter();
organizationEvents.setMaxListeners(250);

export function publishOrganizationEvent(event: OrganizationEvent) {
  organizationEvents.emit(`organization:${event.organizationId}`, event);
}

export function subscribeToOrganizationEvents(organizationId: number, listener: (event: OrganizationEvent) => void) {
  const eventName = `organization:${organizationId}`;
  organizationEvents.on(eventName, listener);
  return () => organizationEvents.off(eventName, listener);
}

function writeEvent(res: Response, event: OrganizationEvent | { type: "connected"; occurredAt: string }) {
  res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
}

export function registerRealtimeRoutes(app: Express) {
  app.get("/api/events/translations", async (req: Request, res: Response) => {
    const organizationId = Number(req.query.organizationId);
    if (!Number.isInteger(organizationId) || organizationId < 1) return res.status(400).json({ error: "organizationId invalide" });

    const user = await sdk.authenticateRequest(req).catch(() => null);
    if (!user) return res.status(401).json({ error: "Authentification requise" });
    const membership = await getActiveMembership(user.id, organizationId);
    if (!membership) return res.status(403).json({ error: "Accès organisationnel refusé" });

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();
    writeEvent(res, { type: "connected", occurredAt: new Date().toISOString() });

    const listener = (event: OrganizationEvent) => writeEvent(res, event);
    const unsubscribe = subscribeToOrganizationEvents(organizationId, listener);
    const keepAlive = setInterval(() => res.write(`: keepalive ${Date.now()}\n\n`), 20_000);
    req.on("close", () => {
      clearInterval(keepAlive);
      unsubscribe();
      res.end();
    });
  });
}
