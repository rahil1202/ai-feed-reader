export function paragraphize(text: string) {
  return text
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function progressFromChunk(sequence: number, total: number) {
  if (!total) return 0;
  return Math.min(1, (sequence + 1) / total);
}
