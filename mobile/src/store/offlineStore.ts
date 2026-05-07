import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { Article, Bookmark, Highlight, Quote, SavedItem } from "@/types/api";
import { OfflineBundle, OfflineSyncEvent, getOfflineBundle, syncOfflineEvents } from "@/features/offline/api";

type OfflineState = {
  bundle: OfflineBundle | null;
  pendingEvents: OfflineSyncEvent[];
  isHydrated: boolean;
  isSyncing: boolean;
  setHydrated: (value: boolean) => void;
  setBundle: (bundle: OfflineBundle) => void;
  queueEvent: (event: OfflineSyncEvent) => void;
  removeEvents: (clientEventIds: string[]) => void;
  downloadBundle: () => Promise<OfflineBundle>;
  syncPending: () => Promise<{ processed: number; failed: number }>;
  getCachedArticle: (articleId: string) => Article | null;
  getEstimatedStorageBytes: () => number;
};

export const useOfflineStore = create<OfflineState>()(
  persist(
    (set, get) => ({
      bundle: null,
      pendingEvents: [],
      isHydrated: false,
      isSyncing: false,
      setHydrated: (isHydrated) => set({ isHydrated }),
      setBundle: (bundle) => set({ bundle }),
      queueEvent: (event) => set((state) => ({ pendingEvents: [...state.pendingEvents, event] })),
      removeEvents: (clientEventIds) =>
        set((state) => ({
          pendingEvents: state.pendingEvents.filter((event) => !clientEventIds.includes(event.clientEventId))
        })),
      downloadBundle: async () => {
        const bundle = await getOfflineBundle();
        set({ bundle });
        return bundle;
      },
      syncPending: async () => {
        const events = get().pendingEvents;
        if (!events.length) {
          return { processed: 0, failed: 0 };
        }

        set({ isSyncing: true });
        try {
          const response = await syncOfflineEvents(events);
          const processedIds = response.results
            .filter((result) => result.status === "processed" || result.status === "duplicate")
            .map((result) => result.clientEventId);

          if (processedIds.length) {
            get().removeEvents(processedIds);
          }

          return {
            processed: processedIds.length,
            failed: response.results.filter((result) => result.status === "failed").length
          };
        } finally {
          set({ isSyncing: false });
        }
      },
      getCachedArticle: (articleId) => {
        const bundle = get().bundle;
        if (!bundle) {
          return null;
        }

        const savedArticle = bundle.items.find((item) => item.article.id === articleId)?.article;
        if (savedArticle) {
          return savedArticle;
        }

        return bundle.bookmarks.find((item) => item.article.id === articleId)?.article ?? null;
      },
      getEstimatedStorageBytes: () => {
        const state = get();
        const serialized = JSON.stringify({
          bundle: state.bundle,
          pendingEvents: state.pendingEvents
        });
        return serialized.length * 2;
      }
    }),
    {
      name: "deepscroll-offline",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        bundle: state.bundle,
        pendingEvents: state.pendingEvents
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      }
    }
  )
);

export function buildOfflineEvent<TType extends OfflineSyncEvent["type"]>(
  type: TType,
  payload: Extract<OfflineSyncEvent, { type: TType }>["payload"]
): Extract<OfflineSyncEvent, { type: TType }> {
  return {
    type,
    payload,
    clientEventId: `${type}:${Date.now()}:${Math.random().toString(36).slice(2, 10)}`,
    clientCreatedAt: new Date().toISOString()
  } as Extract<OfflineSyncEvent, { type: TType }>;
}

export function mergeOfflineHighlights(serverItems: Highlight[], pendingEvents: OfflineSyncEvent[]) {
  const optimistic = pendingEvents
    .filter((event): event is Extract<OfflineSyncEvent, { type: "highlight.create" }> => event.type === "highlight.create")
    .map((event) => ({
      id: event.clientEventId,
      text: event.payload.text,
      note: event.payload.note ?? null,
      createdAt: event.clientCreatedAt,
      savedToQuotes: false,
      reviewCount: 0,
      lastReviewedAt: null,
      article: {
        id: event.payload.articleId,
        title: "Pending sync"
      },
      chunk: {
        id: event.payload.chunkId,
        sequence: 0
      }
    }));

  return [...optimistic, ...serverItems];
}

export function mergeOfflineQuotes(serverItems: Quote[], pendingEvents: OfflineSyncEvent[]) {
  const optimistic = pendingEvents
    .filter((event): event is Extract<OfflineSyncEvent, { type: "quote.create" }> => event.type === "quote.create")
    .map((event) => ({
      id: event.clientEventId,
      text: event.payload.text,
      note: event.payload.note ?? null,
      topicTagsJson: event.payload.topicTags ?? [],
      createdAt: event.clientCreatedAt,
      article: {
        id: event.payload.articleId,
        title: "Pending sync"
      },
      highlight: event.payload.highlightId
        ? {
            id: event.payload.highlightId,
            text: event.payload.text
          }
        : null
    }));

  return [...optimistic, ...serverItems];
}

export function mergeOfflineBookmarks(serverItems: Bookmark[], pendingEvents: OfflineSyncEvent[]) {
  const active = new Map(serverItems.map((item) => [item.article.id, item]));

  for (const event of pendingEvents) {
    if (event.type === "bookmark.create") {
      active.set(event.payload.articleId, {
        id: event.clientEventId,
        createdAt: event.clientCreatedAt,
        article: {
          id: event.payload.articleId,
          title: "Pending sync bookmark",
          content: "",
          estimatedMins: 0,
          createdAt: event.clientCreatedAt
        }
      });
    }

    if (event.type === "bookmark.remove") {
      active.delete(event.payload.articleId);
    }
  }

  return [...active.values()];
}

export function mergeOfflineSavedItems(serverItems: SavedItem[], bundle: OfflineBundle | null) {
  if (!bundle) {
    return serverItems;
  }

  const items = new Map(serverItems.map((item) => [item.article.id, item]));
  for (const cached of bundle.items) {
    if (!items.has(cached.article.id)) {
      items.set(cached.article.id, cached);
    }
  }

  return [...items.values()];
}
