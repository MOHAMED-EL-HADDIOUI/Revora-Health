import { toast } from "sonner";

let installed = false;

function messageForActiveLanguage() {
  const language = document.documentElement.lang;
  if (language === "es") return "La sincronización en tiempo real se reconectará automáticamente.";
  if (language === "en") return "Real-time synchronization will reconnect automatically.";
  return "La synchronisation temps réel va se reconnecter automatiquement.";
}

export function installEventStreamErrorNotifications() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const NativeEventSource = window.EventSource;
  class NotifyingEventSource extends NativeEventSource {
    constructor(url: string | URL, config?: EventSourceInit) {
      super(url, config);
      const target = String(url);
      if (target.includes("/api/events/translations")) {
        this.addEventListener("error", () => toast.error(messageForActiveLanguage(), { id: "revora-sse-reconnect" }));
      }
    }
  }
  window.EventSource = NotifyingEventSource;
}
