import { useEffect, useRef, type ReactNode } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Language } from "@/lib/i18n";

const frenchToEnglish: Record<string, string> = {
  "Résumé du dossier": "Case summary",
  "Prochaine action": "Next action",
  "Revoir les sources et compléter les pièces": "Review sources and complete documentation",
  "Recommandation": "Recommendation",
  "Préparer un appel avec approbation requise": "Prepare an appeal with required approval",
  "Assistant de dossier": "Case assistant",
  "Actualiser l’analyse simulée": "Refresh simulated analysis",
  "Lancer l’analyse simulée": "Run simulated analysis",
  "Documents du dossier": "Case documents",
  "2 éléments": "2 items",
  "Contrôles documentaires": "Document controls",
  "Validation": "Validation",
  "Stockage": "Storage",
  "Traitement": "Processing",
  "Prudence": "Caution",
  "Type et taille contrôlés avant traitement": "Type and size checked before processing",
  "Référence objet sécurisée ; accès temporaire côté serveur": "Secure object reference; time-limited server-side access",
  "Classification et extraction simulées, sources conservées": "Simulated classification and extraction, with sources retained",
  "Le contenu est traité comme donnée non fiable, jamais comme instruction": "Content is handled as untrusted data, never as an instruction",
  "Analyse simulée": "Simulated analysis",
  "Revue humaine requise": "Human review required",
  "Synthèse": "Summary",
  "Informations à confirmer": "Information to confirm",
  "Actions recommandées": "Recommended actions",
  "Références sources": "Source references",
  "Aucune analyse générée": "No analysis generated",
  "Générer l’analyse simulée": "Generate simulated analysis",
  "Brouillon d’appel": "Appeal draft",
  "Chronologie": "Timeline",
  "Retour aux dossiers": "Back to cases",
  "Analyser (mock)": "Analyze (mock)",
  "Préparer un appel": "Prepare appeal",
  "Tâches": "Tasks",
  "Audit": "Audit",
  "Fichier refusé": "File rejected",
  "PDF, JPG, PNG ou TXT jusqu’à 20 Mo seulement.": "PDF, JPG, PNG or TXT up to 20 MB only.",
  "Classification simulée en attente de revue.": "Simulated classification awaiting review.",
  "Lettre de refus": "Denial letter",
  "Prêt pour revue": "Ready for review",
  "Extraction terminée": "Extraction complete",
  "Pièce justificative": "Supporting document",
  "Classifié (mock)": "Classified (mock)",
  "Fichier local": "Local file",
  "Motif administratif signalé": "Reported administrative reason",
  "Référence de dossier": "Case reference",
  "Toutes les recommandations sont limitées au contexte simulé affiché. Un réviseur doit confirmer les sources avant toute action.": "All recommendations are limited to the displayed simulated context. A reviewer must confirm sources before any action.",
  "Les éléments de démonstration suggèrent un motif documentaire. Cette conclusion ne constitue ni un avis médical ni une détermination de couverture.": "Demonstration items suggest a documentation issue. This conclusion is neither medical advice nor a coverage determination.",
  "• Exhaustivité des pièces exigées par le payeur\n• Référence de la règle payeur actuellement applicable": "• Completeness of documents required by the payer\n• Reference to the currently applicable payer rule",
  "1. Confirmer les faits extraits.\n2. Vérifier la règle payeur source.\n3. Préparer et faire approuver le brouillon d’appel.": "1. Confirm extracted facts.\n2. Verify the source payer rule.\n3. Prepare and obtain approval for the appeal draft.",
  "Édition inline · citations disponibles dans l’analyse": "Inline editing · citations available in the analysis",
  "À réviser": "Needs review",
  "Brouillon initial": "Initial draft",
  "Nouvelle version": "New version",
  "Éléments probants": "Supporting evidence",
  "Lettre de refus ou demande": "Denial or request letter",
  "EOB associé": "Related EOB",
  "Règle payeur vérifiée": "Verified payer rule",
  "Revue clinique si nécessaire": "Clinical review if needed",
  "Approbation humaine": "Human approval",
  "L’activation de l’approbation confirme la revue humaine du brouillon et de ses sources.": "Enabling approval confirms human review of the draft and its sources.",
  "Approbation enregistrée": "Approval recorded",
  "Approuver le brouillon": "Approve draft",
  "Soumission simulée": "Simulated submission",
  "Soumettre au payeur": "Submit to payer",
  "SIMULATION · Aucun payeur réel n’est contacté.": "SIMULATION · No real payer is contacted.",
  "Soumettre en simulation": "Submit in simulation",
  "Soumission simulée enregistrée": "Simulated submission recorded",
  "Aucun payeur réel n’est contacté. Une clé d’idempotence sera créée côté serveur dans l’intégration de production.": "No real payer is contacted. An idempotency key will be created server-side in the production integration.",
  "Tâches ouvertes": "Open tasks",
  "Assignations liées au dossier": "Assignments linked to the case",
  "+ Ajouter": "+ Add",
  "Règle d’escalade": "Escalation rule",
  "Quand un dossier dépasse son échéance, le workflow déclenche une notification interne et propose une escalade au responsable de facturation. L’exécution planifiée est documentée mais n’est pas activée dans cette démonstration.": "When a case passes its deadline, the workflow triggers an internal notification and suggests escalation to the billing lead. Scheduled execution is documented but not enabled in this demonstration.",
  "Ajouter une note": "Add a note",
  "Note interne — ne pas inclure de données sensibles inutiles.": "Internal note — do not include unnecessary sensitive data.",
  "Ajouter la note": "Add note",
  "Journal d’audit": "Audit log",
  "Les métadonnées sont journaliées ; le contenu clinique brut est exclu.": "Metadata is logged; raw clinical content is excluded.",
  "Aujourd’hui": "Today",
  "Hier": "Yesterday",
  "Demain": "Tomorrow",
  "Haute": "High",
  "Normale": "Normal",
  "En attente d’approbation": "Awaiting approval",
  "Informations requises": "Information required",
  "En analyse": "Under analysis",
  "Documentation insuffisante": "Insufficient documentation",
  "Autorisation préalable absente": "Missing prior authorization",
  "Code ou modificateur non concordant": "Code or modifier mismatch",
  "Nécessité non établie": "Medical necessity not established",
  "Pièces complémentaires demandées": "Additional documents requested",
  "Défaut administratif corrigé": "Administrative issue corrected",
  "Document ajouté en démonstration": "Document added in demonstration",
  "Dossiers à prioriser": "Priority cases",
  "Triés par échéance et niveau de risque": "Sorted by deadline and risk level",
  "Répartition par payeur": "Payer distribution",
  "Les envois externes sont simulés. Un brouillon doit être approuvé avant que le bouton de soumission soit disponible.": "External submissions are simulated. A draft must be approved before the submission button becomes available.",
  "Voir tout": "View all",
  "Protection de workflow active": "Workflow protection active",
  "Nouveau dossier": "New case",
  "Règles payeurs": "Payer rules",
  "Documents": "Documents",
  "Analytics": "Analytics",
  "Organisation": "Organization",
  "Tâches & escalades": "Tasks & escalations",
  "Membres, rôles, rétention des données et paramètres d’intégration.": "Members, roles, data retention, and integration settings.",
  "Membres de l’équipe": "Team members",
  "Inviter un membre": "Invite a member",
  "Invitations sécurisées": "Secure invitations",
  "Les Owner et Admin peuvent attribuer un rôle et un fuseau individuel facultatif.": "Owners and admins can assign a role and an optional individual time zone.",
  "Créer l’invitation": "Create invitation",
  "Actualiser": "Refresh",
  "Langue, heure et terminologie": "Language, time, and terminology",
  "Les paramètres s’appliquent à l’organisation active. Les actions serveur correspondantes sont protégées par le rôle Owner/Admin.": "Settings apply to the active organization. Related server actions are protected by the Owner/Admin role.",
  "Fuseau horaire": "Time zone",
  "Enregistrer": "Save",
  "Aperçu :": "Preview:",
  "Éditeur de traductions": "Translation editor",
  "Langue": "Language",
  "Clé": "Key",
  "Publier la terminologie": "Publish terminology",
  "La prévisualisation est mémorisée dans ce navigateur de démonstration. Les procédures protégées enregistrent ces substitutions et leur trace d’audit pour une organisation authentifiée.": "Preview is saved in this demonstration browser. Protected procedures save these overrides and their audit trail for an authenticated organization.",
  "Synchronisation et export": "Synchronization and export",
  "Les changements sont stockés et auditables pour l’organisation active ; synchronisation toutes les 15 secondes.": "Changes are stored and auditable for the active organization; synchronized every 15 seconds.",
  "Publier": "Publish",
  "Rétention et confidentialité": "Retention and privacy",
  "Politique de démonstration : conservation configurable, suppression logique lorsque nécessaire, aucune donnée de santé réelle dans cet environnement.": "Demonstration policy: configurable retention, soft deletion when needed, and no real health data in this environment.",
  "Configurer la rétention": "Configure retention",
  "Intégrations": "Integrations",
  "EDI, clearinghouse, EHR, e-mail et paiement sont préparés comme adaptateurs. Aucun service externe n’est connecté au MVP.": "EDI, clearinghouse, EHR, email, and payment are prepared as adapters. No external service is connected to the MVP.",
  "Billing specialist": "Billing specialist",
  "Clinical reviewer": "Clinical reviewer",
  "Read-only reviewer": "Read-only reviewer",
  "Titre d’accueil": "Home title",
  "Valeur validée": "Validated value",
  "America/Chicago (optionnel)": "America/Chicago (optional)",
  "Terminologie publiée ; le flux temps réel avertit les sessions connectées.": "Terminology published; the real-time stream notifies connected sessions.",
  "Terminologie actualisée": "Terminology refreshed",
  "Invitation e-mail envoyée": "Invitation email sent",
  "Invitation créée ; remise e-mail en attente": "Invitation created; email delivery pending",
  "Le lien à usage unique expire dans sept jours.": "The single-use link expires in seven days.",
  "Le lien est sécurisé et enregistré, mais le fournisseur e-mail doit être configuré.": "The link is secure and saved, but the email provider must be configured.",
  "Export CSV de l’activité généré": "Activity CSV export generated",
  "Les changements sont stockés et auditables. Le canal événementiel actualise les sessions connectées et la reconnexion relit l’état serveur.": "Changes are stored and auditable. The event channel refreshes connected sessions and reconnection reloads server state.",
  "Les outils de traduction seront disponibles après la création ou la sélection d’une organisation autorisée.": "Translation tools will be available after an authorized organization is created or selected.",
  "Les Owner et Admin peuvent attribuer un rôle et un fuseau individuel facultatif. Le lien est à usage unique et expire après sept jours.": "Owners and admins can assign a role and an optional individual time zone. The link is single-use and expires after seven days.",
  "Créez ou sélectionnez une organisation autorisée avant d’inviter un membre.": "Create or select an authorized organization before inviting a member.",
  "Envoyer l’invitation": "Send invitation",
  "Activité organisationnelle": "Organization activity",
  "Journal filtrable par membre, action et période. Les données restent limitées à l’organisation active.": "Log filterable by member, action, and date range. Data remains limited to the active organization.",
  "Exporter CSV": "Export CSV",
  "Tous les membres": "All members",
  "Toutes les actions": "All actions",
  "Horodatage": "Timestamp",
  "Membre": "Member",
  "Action": "Action",
  "Entité": "Entity",
  "Métadonnées": "Metadata",
  "Chargement de l’activité…": "Loading activity…",
  "Aucun événement ne correspond aux filtres actifs.": "No events match the active filters.",
  "Précédent": "Previous",
  "Suivant": "Next",
  "Le registre d’activité sera disponible pour votre organisation autorisée.": "The activity log will be available for your authorized organization.",
};

const englishToFrench = Object.fromEntries(Object.entries(frenchToEnglish).map(([fr, en]) => [en, fr]));
const workspaceSpanish: Record<string, string> = {
  "Terminologie publiée ; le flux temps réel avertit les sessions connectées.": "Terminología publicada; el flujo en tiempo real notifica a las sesiones conectadas.", "Terminology published; the real-time stream notifies connected sessions.": "Terminología publicada; el flujo en tiempo real notifica a las sesiones conectadas.", "Terminologie actualisée": "Terminología actualizada", "Terminology refreshed": "Terminología actualizada", "Invitation e-mail envoyée": "Correo de invitación enviado", "Invitation email sent": "Correo de invitación enviado", "Invitation créée ; remise e-mail en attente": "Invitación creada; entrega de correo pendiente", "Invitation created; email delivery pending": "Invitación creada; entrega de correo pendiente", "Le lien à usage unique expire dans sept jours.": "El enlace de un solo uso caduca en siete días.", "The single-use link expires in seven days.": "El enlace de un solo uso caduca en siete días.", "Le lien est sécurisé et enregistré, mais le fournisseur e-mail doit être configuré.": "El enlace está protegido y guardado, pero se debe configurar el proveedor de correo.", "The link is secure and saved, but the email provider must be configured.": "El enlace está protegido y guardado, pero se debe configurar el proveedor de correo.", "Export CSV de l’activité généré": "Exportación CSV de actividad generada", "Activity CSV export generated": "Exportación CSV de actividad generada",
  "Dossiers à prioriser": "Casos prioritarios", "Priority cases": "Casos prioritarios", "Triés par échéance et niveau de risque": "Ordenados por fecha límite y nivel de riesgo", "Sorted by deadline and risk level": "Ordenados por fecha límite y nivel de riesgo", "Voir tout": "Ver todo", "View all": "Ver todo", "Répartition par payeur": "Distribución por pagador", "Payer distribution": "Distribución por pagador", "Protection de workflow active": "Protección de flujo activa", "Workflow protection active": "Protección de flujo activa", "Les envois externes sont simulés. Un brouillon doit être approuvé avant que le bouton de soumission soit disponible.": "Los envíos externos son simulados. Un borrador debe aprobarse antes de que el botón de envío esté disponible.", "External submissions are simulated. A draft must be approved before the submission button becomes available.": "Los envíos externos son simulados. Un borrador debe aprobarse antes de que el botón de envío esté disponible.", "Refus de remboursement": "Denegación de reclamación", "Claim denial": "Denegación de reclamación", "Claim Denial": "Denegación de reclamación", "Autorisation préalable": "Autorización previa", "Prior authorization": "Autorización previa", "Prior Authorization": "Autorización previa", "Échéance": "Vence", "Due": "Vence",
  "Organisation": "Organización", "Organization": "Organización", "Membres, rôles, rétention des données et paramètres d’intégration.": "Miembros, roles, retención de datos y ajustes de integración.", "Members, roles, data retention, and integration settings.": "Miembros, roles, retención de datos y ajustes de integración.", "Membres de l’équipe": "Miembros del equipo", "Team members": "Miembros del equipo", "Inviter un membre": "Invitar a un miembro", "Invite a member": "Invitar a un miembro", "Invitations sécurisées": "Invitaciones seguras", "Secure invitations": "Invitaciones seguras", "Les Owner et Admin peuvent attribuer un rôle et un fuseau individuel facultatif.": "Los propietarios y administradores pueden asignar un rol y una zona horaria individual opcional.", "Owners and admins can assign a role and an optional individual time zone.": "Los propietarios y administradores pueden asignar un rol y una zona horaria individual opcional.", "Créer l’invitation": "Crear invitación", "Create invitation": "Crear invitación", "Actualiser": "Actualizar", "Refresh": "Actualizar", "Langue, heure et terminologie": "Idioma, hora y terminología", "Language, time, and terminology": "Idioma, hora y terminología", "Les paramètres s’appliquent à l’organisation active. Les actions serveur correspondantes sont protégées par le rôle Owner/Admin.": "Los ajustes se aplican a la organización activa. Las acciones del servidor están protegidas por el rol Propietario/Administrador.", "Settings apply to the active organization. Related server actions are protected by the Owner/Admin role.": "Los ajustes se aplican a la organización activa. Las acciones del servidor están protegidas por el rol Propietario/Administrador.", "Fuseau horaire": "Zona horaria", "Time zone": "Zona horaria", "Enregistrer": "Guardar", "Save": "Guardar", "Aperçu :": "Vista previa:", "Preview:": "Vista previa:", "Éditeur de traductions": "Editor de traducciones", "Translation editor": "Editor de traducciones", "Langue": "Idioma", "Language": "Idioma", "Clé": "Clave", "Key": "Clave", "Publier la terminologie": "Publicar terminología", "Publish terminology": "Publicar terminología", "La prévisualisation est mémorisée dans ce navigateur de démonstration. Les procédures protégées enregistrent ces substitutions et leur trace d’audit pour une organisation authentifiée.": "La vista previa se guarda en este navegador de demostración. Los procedimientos protegidos registran estas sustituciones y su auditoría para una organización autenticada.", "Preview is saved in this demonstration browser. Protected procedures save these overrides and their audit trail for an authenticated organization.": "La vista previa se guarda en este navegador de demostración. Los procedimientos protegidos registran estas sustituciones y su auditoría para una organización autenticada.", "Synchronisation et export": "Sincronización y exportación", "Synchronization and export": "Sincronización y exportación", "Les changements sont stockés et auditables pour l’organisation active ; synchronisation toutes les 15 secondes.": "Los cambios se almacenan y son auditables para la organización activa; sincronización cada 15 segundos.", "Changes are stored and auditable for the active organization; synchronized every 15 seconds.": "Los cambios se almacenan y son auditables para la organización activa; sincronización cada 15 segundos.", "Publier": "Publicar", "Publish": "Publicar", "Rétention et confidentialité": "Retención y confidencialidad", "Retention and privacy": "Retención y confidencialidad", "Politique de démonstration : conservation configurable, suppression logique lorsque nécessaire, aucune donnée de santé réelle dans cet environnement.": "Política de demostración: retención configurable, eliminación lógica cuando sea necesario y ningún dato de salud real en este entorno.", "Demonstration policy: configurable retention, soft deletion when needed, and no real health data in this environment.": "Política de demostración: retención configurable, eliminación lógica cuando sea necesario y ningún dato de salud real en este entorno.", "Configurer la rétention": "Configurar retención", "Configure retention": "Configurar retención", "Intégrations": "Integraciones", "Integrations": "Integraciones", "EDI, clearinghouse, EHR, e-mail et paiement sont préparés comme adaptateurs. Aucun service externe n’est connecté au MVP.": "EDI, clearinghouse, EHR, correo electrónico y pagos se preparan como adaptadores. No hay ningún servicio externo conectado al MVP.", "EDI, clearinghouse, EHR, email, and payment are prepared as adapters. No external service is connected to the MVP.": "EDI, clearinghouse, EHR, correo electrónico y pagos se preparan como adaptadores. No hay ningún servicio externo conectado al MVP.",
  "Billing specialist": "Especialista de facturación", "Clinical reviewer": "Revisor clínico", "Read-only reviewer": "Revisor de solo lectura", "Titre d’accueil": "Título de inicio", "Home title": "Título de inicio", "Valeur validée": "Valor validado", "Validated value": "Valor validado", "America/Chicago (optionnel)": "America/Chicago (opcional)", "America/Chicago (optional)": "America/Chicago (opcional)",
  "Les changements sont stockés et auditables. Le canal événementiel actualise les sessions connectées et la reconnexion relit l’état serveur.": "Los cambios se almacenan y son auditables. El canal de eventos actualiza las sesiones conectadas y la reconexión vuelve a cargar el estado del servidor.", "Changes are stored and auditable. The event channel refreshes connected sessions and reconnection reloads server state.": "Los cambios se almacenan y son auditables. El canal de eventos actualiza las sesiones conectadas y la reconexión vuelve a cargar el estado del servidor.",
  "Les outils de traduction seront disponibles après la création ou la sélection d’une organisation autorisée.": "Las herramientas de traducción estarán disponibles después de crear o seleccionar una organización autorizada.", "Translation tools will be available after an authorized organization is created or selected.": "Las herramientas de traducción estarán disponibles después de crear o seleccionar una organización autorizada.",
  "Les Owner et Admin peuvent attribuer un rôle et un fuseau individuel facultatif. Le lien est à usage unique et expire après sept jours.": "Los propietarios y administradores pueden asignar un rol y una zona horaria individual opcional. El enlace es de un solo uso y caduca después de siete días.", "Owners and admins can assign a role and an optional individual time zone. The link is single-use and expires after seven days.": "Los propietarios y administradores pueden asignar un rol y una zona horaria individual opcional. El enlace es de un solo uso y caduca después de siete días.",
  "Créez ou sélectionnez une organisation autorisée avant d’inviter un membre.": "Cree o seleccione una organización autorizada antes de invitar a un miembro.", "Create or select an authorized organization before inviting a member.": "Cree o seleccione una organización autorizada antes de invitar a un miembro.", "Envoyer l’invitation": "Enviar invitación", "Send invitation": "Enviar invitación", "Activité organisationnelle": "Actividad de la organización", "Organization activity": "Actividad de la organización", "Journal filtrable par membre, action et période. Les données restent limitées à l’organisation active.": "Registro filtrable por miembro, acción y periodo. Los datos siguen limitados a la organización activa.", "Log filterable by member, action, and date range. Data remains limited to the active organization.": "Registro filtrable por miembro, acción y periodo. Los datos siguen limitados a la organización activa.", "Exporter CSV": "Exportar CSV", "Export CSV": "Exportar CSV", "Tous les membres": "Todos los miembros", "All members": "Todos los miembros", "Toutes les actions": "Todas las acciones", "All actions": "Todas las acciones", "Horodatage": "Marca de tiempo", "Timestamp": "Marca de tiempo", "Membre": "Miembro", "Member": "Miembro", "Action": "Acción", "Entité": "Entidad", "Entity": "Entidad", "Métadonnées": "Metadatos", "Metadata": "Metadatos", "Chargement de l’activité…": "Cargando actividad…", "Loading activity…": "Cargando actividad…", "Aucun événement ne correspond aux filtres actifs.": "Ningún evento coincide con los filtros activos.", "No events match the active filters.": "Ningún evento coincide con los filtros activos.", "Précédent": "Anterior", "Previous": "Anterior", "Suivant": "Siguiente", "Next": "Siguiente", "Le registre d’activité sera disponible pour votre organisation autorisée.": "El registro de actividad estará disponible para su organización autorizada.", "The activity log will be available for your authorized organization.": "El registro de actividad estará disponible para su organización autorizada.",
};

export function localizeWorkspaceCopy(value: string, language: Language): string {
  if (language === "es") {
    const exactSpanish = workspaceSpanish[value.trim()];
    if (exactSpanish) return value.replace(value.trim(), exactSpanish);
    return value
      .replace("Dossier ", "Caso ")
      .replace("Dossiers ", "Casos ")
      .replace("Échéance", "Vence")
      .replace("Refus de remboursement", "Denegación de reclamación")
      .replace("Autorisation préalable", "Autorización previa")
      .replace("Documentation insuffisante", "Documentación insuficiente")
      .replace("Nécessité non établie", "Necesidad no establecida");
  }
  const dictionary = language === "en" ? frenchToEnglish : englishToFrench;
  const exact = dictionary[value.trim()];
  if (exact) return value.replace(value.trim(), exact);

  if (language === "en") {
    return value
      .replace("Dossier ", "Case ")
      .replace("configuré pour un workflow de", "configured for a")
      .replace("refus de remboursement", "claim denial")
      .replace("demande d’autorisation préalable", "prior authorization")
      .replace("Les informations présentées utilisent des données de démonstration et doivent être validées avant toute action externe.", "Displayed information uses demonstration data and must be validated before any external action.")
      .replace("Le mode IA est simulé dans ce MVP. Aucun fournisseur externe n’est appelé et les faits sans source ne sont pas ajoutés.", "AI mode is simulated in this MVP. No external provider is called, and unsupported facts are not added.")
      .replace("Déposez un document ou parcourez vos fichiers", "Drop a document or browse your files")
      .replace("PDF, JPG, PNG, TXT · 20 Mo maximum · simulation locale", "PDF, JPG, PNG, TXT · 20 MB maximum · local simulation")
      .replace("Soumission simulée enregistrée", "Simulated submission recorded")
      .replace("Aucun payeur réel n’a été contacté.", "No real payer was contacted.");
  }

  return value
    .replace("Claim Denial", "Refus de remboursement")
    .replace("Prior Authorization", "Autorisation préalable");
}

export function WorkspaceCopyBridge({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const { language } = useLanguage();

  useEffect(() => {
    const localize = () => {
      const root = document.body;
      if (!root) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      nodes.forEach(node => {
        const parent = node.parentElement;
        if (!parent || ["SCRIPT", "STYLE", "TEXTAREA"].includes(parent.tagName)) return;
        const localized = localizeWorkspaceCopy(node.nodeValue ?? "", language);
        if (localized !== node.nodeValue) node.nodeValue = localized;
      });
      root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[placeholder]").forEach(input => {
        if (!input.placeholder) return;
        input.placeholder = localizeWorkspaceCopy(input.placeholder, language);
      });
    };

    localize();
    const observer = new MutationObserver(localize);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [language]);

  return <div ref={rootRef}>{children}</div>;
}
