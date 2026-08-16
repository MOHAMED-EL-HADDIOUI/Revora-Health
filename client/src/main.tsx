import { trpc } from "@/lib/trpc";
import { COOKIE_NAME, UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot, type Root } from "react-dom/client";
import { toast } from "sonner";
import superjson from "superjson";
import App from "./App";
import { startLogin } from "./const";
import { installEventStreamErrorNotifications } from "./lib/eventStreamNotifications";
import { requestErrorMessage, requestErrorScope } from "./lib/requestErrorCopy";
import "./index.css";

declare global {
  interface Window {
    __revoraReactRoot?: Root;
  }
}

const queryClient = new QueryClient();
installEventStreamErrorNotifications();

const showRequestError = (error: unknown, requestKey: unknown) => {
  if (error instanceof TRPCClientError && error.message === UNAUTHED_ERR_MSG) return;
  const language = document.documentElement.lang === "es" ? "es" : document.documentElement.lang === "en" ? "en" : "fr";
  const scope = requestErrorScope(requestKey);
  toast.error(requestErrorMessage(scope, language), { description: error instanceof Error ? error.message : undefined, id: `revora-request-error-${scope}` });
};

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) return;

  startLogin();
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    showRequestError(error, event.query.queryKey);
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    showRequestError(error, event.mutation.options.mutationKey);
    console.error("[API Mutation Error]", error);
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      headers() {
        // Preview auto-login fallback: when the browser blocks iframe cookies
        // (Safari ITP / private browsing / WebView), the runtime mirrors the
        // session into sessionStorage so we can forward it as a Bearer token.
        // The regular OAuth cookie flow keeps working and takes priority server-side.
        try {
          const raw = sessionStorage.getItem("manus-cookie");
          if (raw) {
            const prefix = `${COOKIE_NAME}=`;
            const pair = raw.split(";").find(s => s.trim().startsWith(prefix));
            const token = pair?.trim().slice(prefix.length);
            if (token) {
              return { Authorization: `Bearer ${token}` };
            }
          }
        } catch {
          // sessionStorage unavailable
        }
        return {};
      },
      fetch(input, init) {
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
        });
      },
    }),
  ],
});

const rootContainer = document.getElementById("root");
if (!rootContainer) throw new Error("Le conteneur React #root est introuvable.");

const appRoot = window.__revoraReactRoot ?? createRoot(rootContainer);
window.__revoraReactRoot = appRoot;

appRoot.render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);
