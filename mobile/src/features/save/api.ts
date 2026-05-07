import { apiFetch } from "@/api/client";
import { Article } from "@/types/api";

export function saveUrl(url: string) {
  return apiFetch<Article>("/save-url", {
    method: "POST",
    body: JSON.stringify({ url })
  });
}

export function saveText(title: string, content: string, author?: string) {
  return apiFetch<Article>("/save-text", {
    method: "POST",
    body: JSON.stringify({ title, content, author })
  });
}

export function createSignedPdfUpload(filename: string) {
  return apiFetch<{ storagePath: string; token: string; signedUrl: string }>("/uploads/pdf-signed-url", {
    method: "POST",
    body: JSON.stringify({ filename })
  });
}

export function savePdfFromStorage(storagePath: string, title?: string) {
  return apiFetch<Article>("/save-pdf-from-storage", {
    method: "POST",
    body: JSON.stringify({ storagePath, title })
  });
}
