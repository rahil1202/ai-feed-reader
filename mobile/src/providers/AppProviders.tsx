import { PropsWithChildren, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { supabase } from "@/api/supabase";
import { useOfflineStore } from "@/store/offlineStore";
import { useSessionStore } from "@/store/sessionStore";
import { colors } from "@/theme/colors";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000,
      refetchOnReconnect: true
    }
  }
});

export function AppProviders({ children }: PropsWithChildren) {
  const setSession = useSessionStore((state) => state.setSession);
  const syncPending = useOfflineStore((state) => state.syncPending);
  const downloadBundle = useOfflineStore((state) => state.downloadBundle);
  const bundle = useOfflineStore((state) => state.bundle);
  const isHydrated = useOfflineStore((state) => state.isHydrated);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, [setSession]);

  useEffect(() => {
    if (!isHydrated || !useSessionStore.getState().session) {
      return;
    }

    syncPending().catch(() => undefined);
  }, [isHydrated, syncPending]);

  useEffect(() => {
    if (!isHydrated || !useSessionStore.getState().session) {
      return;
    }

    const downloadedAt = bundle?.downloadedAt ? new Date(bundle.downloadedAt).getTime() : 0;
    const isStale = !downloadedAt || Date.now() - downloadedAt > 6 * 60 * 60 * 1000;

    if (!isStale) {
      return;
    }

    downloadBundle().catch(() => undefined);
  }, [bundle?.downloadedAt, downloadBundle, isHydrated]);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" backgroundColor={colors.cream} />
      {children}
    </QueryClientProvider>
  );
}
