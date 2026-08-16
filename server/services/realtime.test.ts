import { describe, expect, it, vi } from "vitest";
import { publishOrganizationEvent, subscribeToOrganizationEvents } from "./realtime";

describe("canal événementiel organisationnel", () => {
  it("diffuse uniquement auprès des abonnés de la même organisation et nettoie l’abonnement", () => {
    const sameOrganization = vi.fn();
    const otherOrganization = vi.fn();
    const unsubscribe = subscribeToOrganizationEvents(41, sameOrganization);
    subscribeToOrganizationEvents(42, otherOrganization);
    const event = { type: "translation.updated" as const, organizationId: 41, payload: { language: "fr" as const, translationKey: "home.title", updatedById: 9 }, occurredAt: "2026-08-15T12:00:00.000Z" };
    publishOrganizationEvent(event);
    expect(sameOrganization).toHaveBeenCalledWith(event);
    expect(otherOrganization).not.toHaveBeenCalled();
    unsubscribe();
    publishOrganizationEvent(event);
    expect(sameOrganization).toHaveBeenCalledTimes(1);
  });
});
