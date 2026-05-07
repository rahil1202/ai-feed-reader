import { apiFetch } from "@/api/client";
import { Highlight } from "@/types/api";

export function createHighlight(payload: {
  articleId: string;
  chunkId: string;
  text: string;
  note?: string;
  startOffset: number;
  endOffset: number;
}) {
  return apiFetch<Highlight>("/highlight", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function getHighlights() {
  return apiFetch<{ items: Highlight[] }>("/highlights");
}
