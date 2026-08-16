type InvitationEmailInput = {
  recipientEmail: string;
  organizationName: string;
  inviterName: string;
  role: string;
  expiresAt: Date;
  acceptUrl: string;
};

export type InvitationEmailDelivery = {
  status: "sent" | "failed" | "not_configured";
  providerMessageId?: string;
  error?: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character] ?? character);
}

function humanizeRole(role: string) {
  return role.replaceAll("_", " ").replace(/\b\w/g, character => character.toUpperCase());
}

export async function sendOrganizationInvitationEmail(input: InvitationEmailInput): Promise<InvitationEmailDelivery> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { status: "not_configured", error: "RESEND_API_KEY absent : invitation créée sans remise e-mail." };
  }

  const sender = process.env.RESEND_FROM_EMAIL ?? "Revora Health <onboarding@resend.dev>";
  const expiry = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" }).format(input.expiresAt);
  const safeOrganization = escapeHtml(input.organizationName);
  const safeInviter = escapeHtml(input.inviterName);
  const safeRole = escapeHtml(humanizeRole(input.role));
  const safeUrl = escapeHtml(input.acceptUrl);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: sender,
        to: [input.recipientEmail],
        subject: `Invitation à rejoindre ${input.organizationName} sur Revora Health`,
        text: `${input.inviterName} vous invite à rejoindre ${input.organizationName} avec le rôle ${humanizeRole(input.role)}. Acceptez l’invitation avant le ${expiry} : ${input.acceptUrl}`,
        html: `<main style="font-family:Arial,sans-serif;color:#15314e;line-height:1.5"><h1>Invitation Revora Health</h1><p><strong>${safeInviter}</strong> vous invite à rejoindre <strong>${safeOrganization}</strong> avec le rôle <strong>${safeRole}</strong>.</p><p>Ce lien est personnel, à usage unique, et expire le <strong>${expiry} UTC</strong>.</p><p><a href="${safeUrl}" style="display:inline-block;background:#102e52;color:#fff;padding:12px 18px;border-radius:7px;text-decoration:none;font-weight:700">Accepter l’invitation</a></p><p>Si vous n’attendiez pas cette invitation, vous pouvez ignorer cet e-mail.</p></main>`,
      }),
    });
    const responseBody = await response.json().catch(() => ({})) as { id?: string; message?: string; name?: string };
    if (!response.ok) {
      const error = responseBody.message ?? responseBody.name ?? `Le fournisseur a répondu ${response.status}.`;
      console.error("[InvitationEmail] Remise refusée", { status: response.status, error });
      return { status: "failed", error };
    }
    return { status: "sent", providerMessageId: responseBody.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur réseau inconnue pendant la remise e-mail.";
    console.error("[InvitationEmail] Erreur de remise", message);
    return { status: "failed", error: message };
  }
}
