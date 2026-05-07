import { create } from "zustand";
import { Session } from "@supabase/supabase-js";

type SessionState = {
  session: Session | null;
  feedTab: "discover" | "library";
  setSession: (session: Session | null) => void;
  setFeedTab: (tab: "discover" | "library") => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  session: null,
  feedTab: "discover",
  setSession: (session) => set({ session }),
  setFeedTab: (feedTab) => set({ feedTab })
}));
