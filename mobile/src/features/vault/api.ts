import { apiFetch } from "@/api/client";
import { Highlight, Quote } from "@/types/api";

export function getHighlightsLibrary() {
  return apiFetch<{ items: Highlight[] }>("/highlights/library");
}

export function reviewHighlight(highlightId: string) {
  return apiFetch<Highlight>(`/highlights/${highlightId}/reviewed`, {
    method: "POST"
  });
}

export function getQuotes() {
  return apiFetch<{ items: Quote[] }>("/quotes");
}

export function createQuote(payload: { articleId: string; highlightId?: string; text: string; note?: string; topicTags?: string[] }) {
  return apiFetch<Quote>("/quotes", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}
