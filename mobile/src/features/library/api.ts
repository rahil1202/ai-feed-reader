import { apiFetch } from "@/api/client";
import { Bookmark, SavedItem } from "@/types/api";

export function getLibrary() {
  return apiFetch<{ items: SavedItem[] }>("/library");
}

export function getBookmarks() {
  return apiFetch<{ items: Bookmark[] }>("/bookmarks");
}

export function createBookmark(articleId: string) {
  return apiFetch<Bookmark>("/bookmarks", {
    method: "POST",
    body: JSON.stringify({ articleId })
  });
}

export function removeBookmark(articleId: string) {
  return apiFetch<{ success: boolean }>(`/bookmarks/${articleId}`, {
    method: "DELETE"
  });
}
