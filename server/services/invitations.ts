export type InvitationStatus = "pending" | "accepted" | "cancelled" | "expired";

export function evaluateInvitation(status: InvitationStatus, expiresAt: Date, email: string, userEmail: string, now = new Date()) {
  if (email.trim().toLowerCase() !== userEmail.trim().toLowerCase()) return "email_mismatch" as const;
  if (status === "accepted") return "already_accepted" as const;
  if (status === "cancelled") return "cancelled" as const;
  if (status === "expired" || expiresAt.getTime() <= now.getTime()) return "expired" as const;
  return "accepted" as const;
}
