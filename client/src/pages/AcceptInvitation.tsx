import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useLanguage } from "@/contexts/LanguageContext";
import { Check, LoaderCircle, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

export default function AcceptInvitation() {
  const { language } = useLanguage();
  const [, setLocation] = useLocation();
  const token = new URLSearchParams(window.location.search).get("token")?.trim() ?? "";
  const { isAuthenticated, loading, user } = useAuth();
  const [accepted, setAccepted] = useState(false);
  const copy = {
    fr: { invalidTitle: "Lien d’invitation invalide", invalidBody: "Demandez à un administrateur de vous transmettre un lien d’invitation Revora Health valide.", home: "Retour à l’accueil", checking: "Vérification de votre session sécurisée…", acceptedTitle: "Invitation acceptée", acceptedBody: "Votre rôle a été ajouté à l’organisation. Vous pouvez maintenant ouvrir le cockpit opérationnel.", workspace: "Ouvrir le cockpit", joinTitle: "Rejoindre une organisation", joinBody: "Connectez-vous avec l’adresse e-mail qui a reçu l’invitation. Le lien est personnel, à usage unique et vérifié côté serveur.", signIn: "Se connecter pour continuer", secure: "Invitation sécurisée", confirm: "Confirmer votre accès", signedIn: "Vous êtes connecté en tant que", verified: "utilisateur vérifié", confirmation: "L’acceptation lie ce compte à l’organisation invitante.", accept: "Accepter l’invitation", failed: "Cette invitation ne peut pas être acceptée. Vérifiez que le lien n’a pas expiré, n’a pas déjà été utilisé et que vous utilisez l’adresse e-mail invitée." },
    en: { invalidTitle: "Invalid invitation link", invalidBody: "Ask an administrator to send you a valid Revora Health invitation link.", home: "Back to home", checking: "Checking your secure session…", acceptedTitle: "Invitation accepted", acceptedBody: "Your role has been added to the organization. You can now open the operations workspace.", workspace: "Open workspace", joinTitle: "Join an organization", joinBody: "Sign in with the email address that received the invitation. The link is personal, single-use, and verified server-side.", signIn: "Sign in to continue", secure: "Secure invitation", confirm: "Confirm your access", signedIn: "You are signed in as", verified: "verified user", confirmation: "Accepting links this account to the inviting organization.", accept: "Accept invitation", failed: "This invitation cannot be accepted. Check that the link has not expired or already been used and that you are using the invited email address." },
    es: { invalidTitle: "Enlace de invitación no válido", invalidBody: "Pida a un administrador que le envíe un enlace de invitación válido de Revora Health.", home: "Volver al inicio", checking: "Verificando su sesión segura…", acceptedTitle: "Invitación aceptada", acceptedBody: "Su rol se ha añadido a la organización. Ahora puede abrir el centro de operaciones.", workspace: "Abrir centro de operaciones", joinTitle: "Unirse a una organización", joinBody: "Inicie sesión con la dirección de correo electrónico que recibió la invitación. El enlace es personal, de un solo uso y se verifica en el servidor.", signIn: "Iniciar sesión para continuar", secure: "Invitación segura", confirm: "Confirme su acceso", signedIn: "Ha iniciado sesión como", verified: "usuario verificado", confirmation: "La aceptación vincula esta cuenta a la organización que le invita.", accept: "Aceptar invitación", failed: "Esta invitación no se puede aceptar. Compruebe que el enlace no haya caducado, no se haya usado ya y que está usando la dirección de correo invitada." },
  }[language];
  const accept = trpc.revora.members.acceptInvitation.useMutation({
    onSuccess: () => {
      localStorage.removeItem("revora-pending-invitation-token");
      setAccepted(true);
    },
  });

  const signIn = () => {
    localStorage.setItem("revora-pending-invitation-token", token);
    startLogin();
  };

  const card = (content: React.ReactNode) => <main className="grid min-h-screen place-items-center bg-[#f5f8fb] p-5 text-[#15314e]"><section className="w-full max-w-lg rounded-2xl border border-[#dce7ee] bg-white p-7 shadow-[0_14px_32px_rgba(24,55,83,0.08)]">{content}</section></main>;
  if (!token || token.length < 32) return card(<><p className="text-sm font-semibold text-[#b5433f]">{copy.invalidTitle}</p><p className="mt-2 text-sm leading-6 text-[#5a758c]">{copy.invalidBody}</p><button onClick={() => setLocation("/")} className="mt-6 rounded-lg bg-[#102e52] px-4 py-2.5 text-sm font-semibold text-white">{copy.home}</button></>);
  if (loading) return card(<div className="flex items-center gap-3"><LoaderCircle className="size-5 animate-spin text-[#1b7b79]" /><p className="text-sm text-[#5a758c]">{copy.checking}</p></div>);
  if (accepted) return card(<><div className="grid size-11 place-items-center rounded-xl bg-[#e4f4ef] text-[#1b7b79]"><Check className="size-6" /></div><h1 className="mt-5 text-xl font-semibold tracking-[-0.03em]">{copy.acceptedTitle}</h1><p className="mt-2 text-sm leading-6 text-[#5a758c]">{copy.acceptedBody}</p><button onClick={() => setLocation("/workspace")} className="mt-6 rounded-lg bg-[#102e52] px-4 py-2.5 text-sm font-semibold text-white">{copy.workspace}</button></>);
  if (!isAuthenticated) return card(<><div className="grid size-11 place-items-center rounded-xl bg-[#e8f3f2] text-[#1b7b79]"><ShieldCheck className="size-6" /></div><h1 className="mt-5 text-xl font-semibold tracking-[-0.03em]">{copy.joinTitle}</h1><p className="mt-2 text-sm leading-6 text-[#5a758c]">{copy.joinBody}</p><button onClick={signIn} className="mt-6 rounded-lg bg-[#102e52] px-4 py-2.5 text-sm font-semibold text-white">{copy.signIn}</button></>);
  return card(<><p className="text-xs font-bold uppercase tracking-[0.13em] text-[#1b7b79]">{copy.secure}</p><h1 className="mt-3 text-xl font-semibold tracking-[-0.03em]">{copy.confirm}</h1><p className="mt-2 text-sm leading-6 text-[#5a758c]">{copy.signedIn} <strong>{user?.email ?? user?.name ?? copy.verified}</strong>. {copy.confirmation}</p>{accept.error ? <p className="mt-4 rounded-lg bg-[#fff0ee] p-3 text-sm text-[#a33e3b]">{copy.failed}<span className="mt-1 block text-xs opacity-80">{accept.error.message}</span></p> : null}<button onClick={() => accept.mutate({ token })} disabled={accept.isPending} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#102e52] px-4 py-2.5 text-sm font-semibold text-white disabled:bg-[#94a9b8]">{accept.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}{copy.accept}</button></>);
}
