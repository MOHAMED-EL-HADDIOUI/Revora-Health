import type { Language } from "./i18n";

export type RequestErrorScope = "activity" | "activityExport" | "invitation" | "translation" | "document" | "generic";

export function requestErrorScope(requestKey: unknown): RequestErrorScope {
  const key = JSON.stringify(requestKey).toLowerCase();
  if (key.includes("audit") && key.includes("export")) return "activityExport";
  if (key.includes("audit") && (key.includes("list") || key.includes("filteroptions"))) return "activity";
  if (key.includes("members") && key.includes("invite")) return "invitation";
  if (key.includes("translations")) return "translation";
  if (key.includes("documents")) return "document";
  return "generic";
}

export function requestErrorMessage(scope: RequestErrorScope, language: Language) {
  const copy = {
    fr: {
      activity: "Impossible de charger le registre d’activité. Actualisez la page ou vérifiez vos autorisations.",
      activityExport: "L’export CSV de l’activité a échoué. Réessayez avec des filtres plus restreints.",
      invitation: "L’invitation n’a pas pu être créée. Vérifiez l’adresse e-mail et vos autorisations.",
      translation: "La mise à jour de traduction a échoué. Votre modification n’a pas été publiée.",
      document: "Le document a été refusé. Vérifiez son format, son extension et sa taille maximale de 20 Mo.",
      generic: "Cette action n’a pas pu être effectuée. Veuillez réessayer.",
    },
    en: {
      activity: "The activity log could not be loaded. Refresh the page or check your permissions.",
      activityExport: "The activity CSV export failed. Try again with narrower filters.",
      invitation: "The invitation could not be created. Check the email address and your permissions.",
      translation: "The translation update failed. Your change was not published.",
      document: "The document was rejected. Check its format, extension, and 20 MB maximum size.",
      generic: "This action could not be completed. Please try again.",
    },
    es: {
      activity: "No se pudo cargar el registro de actividad. Actualice la página o compruebe sus permisos.",
      activityExport: "La exportación CSV de actividad falló. Vuelva a intentarlo con filtros más acotados.",
      invitation: "No se pudo crear la invitación. Compruebe la dirección de correo y sus permisos.",
      translation: "La actualización de traducción falló. Su cambio no se ha publicado.",
      document: "El documento fue rechazado. Compruebe el formato, la extensión y el límite de 20 MB.",
      generic: "No se pudo completar esta acción. Inténtelo de nuevo.",
    },
  };
  return copy[language][scope];
}
