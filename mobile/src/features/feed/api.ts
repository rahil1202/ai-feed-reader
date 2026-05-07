import { apiFetch } from "@/api/client";
import { Article, FeedResponse, SavedItem } from "@/types/api";

export function getDiscoverFeed(cursor?: string) {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  return apiFetch<FeedResponse<Article>>(`/discover-feed${query}`);
}

export function getLibraryFeed(cursor?: string) {
  const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
  return apiFetch<FeedResponse<SavedItem>>(`/library-feed${query}`);
}
