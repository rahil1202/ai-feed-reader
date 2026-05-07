import { apiFetch } from "@/api/client";
import { Bookmark, Highlight, Quote, SavedItem } from "@/types/api";

export type OfflineSyncEvent =
  | {
      type: "highlight.create";
      clientEventId: string;
      clientCreatedAt: string;
      payload: {
        articleId: string;
        chunkId: string;
        text: string;
        note?: string;
        startOffset: number;
        endOffset: number;
      };
    }
  | {
      type: "quote.create";
      clientEventId: string;
      clientCreatedAt: string;
      payload: {
        articleId: string;
        highlightId?: string;
        text: string;
        note?: string;
        topicTags?: string[];
      };
    }
  | {
      type: "bookmark.create";
      clientEventId: string;
      clientCreatedAt: string;
      payload: {
        articleId: string;
      };
    }
  | {
      type: "bookmark.remove";
      clientEventId: string;
      clientCreatedAt: string;
      payload: {
        articleId: string;
      };
    };

export type OfflineBundle = {
  downloadedAt: string;
  items: SavedItem[];
  bookmarks: Bookmark[];
  highlights: Highlight[];
  quotes: Quote[];
};

export function getOfflineBundle() {
  return apiFetch<OfflineBundle>("/offline/feed-bundle");
}

export function syncOfflineEvents(events: OfflineSyncEvent[]) {
  return apiFetch<{
    results: Array<{
      clientEventId: string;
      status: "processed" | "duplicate" | "failed";
      message?: string;
    }>;
  }>("/offline/sync", {
    method: "POST",
    body: JSON.stringify({ events })
  });
}
