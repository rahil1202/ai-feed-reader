"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.chunkContent = chunkContent;
const TARGET_WORDS = 180;
const MAX_WORDS = 260;
const AVG_WPM = 200;
function chunkContent({ title, content }) {
    const paragraphs = content
        .split(/\n{2,}/)
        .map((part) => part.trim())
        .filter(Boolean);
    const chunks = [];
    let buffer = "";
    let bufferStart = 0;
    let cursor = 0;
    const pushChunk = (text, start) => {
        const normalized = text.trim();
        if (!normalized)
            return;
        const words = normalized.split(/\s+/).filter(Boolean);
        chunks.push({
            title: title ?? undefined,
            content: normalized,
            wordCount: words.length,
            charStart: start,
            charEnd: start + normalized.length,
            estimatedSecs: Math.max(15, Math.ceil((words.length / AVG_WPM) * 60))
        });
    };
    const flushBuffer = () => {
        if (!buffer.trim())
            return;
        pushChunk(buffer, bufferStart);
        buffer = "";
    };
    for (const paragraph of paragraphs) {
        const nextBuffer = buffer ? `${buffer}\n\n${paragraph}` : paragraph;
        const nextWords = nextBuffer.split(/\s+/).filter(Boolean).length;
        if (!buffer) {
            bufferStart = content.indexOf(paragraph, cursor);
        }
        if (nextWords <= TARGET_WORDS || (buffer && nextWords <= MAX_WORDS)) {
            buffer = nextBuffer;
            cursor = bufferStart + buffer.length;
            continue;
        }
        if (buffer) {
            flushBuffer();
        }
        const paragraphWords = paragraph.split(/\s+/).filter(Boolean).length;
        if (paragraphWords <= MAX_WORDS) {
            bufferStart = content.indexOf(paragraph, cursor);
            buffer = paragraph;
            cursor = bufferStart + paragraph.length;
            continue;
        }
        const sentences = paragraph.match(/[^.!?]+[.!?]+|\S.+$/g) ?? [paragraph];
        let sentenceBuffer = "";
        let sentenceStart = content.indexOf(paragraph, cursor);
        let sentenceCursor = sentenceStart;
        for (const sentence of sentences) {
            const candidate = sentenceBuffer ? `${sentenceBuffer} ${sentence.trim()}` : sentence.trim();
            const candidateWords = candidate.split(/\s+/).filter(Boolean).length;
            if (!sentenceBuffer) {
                sentenceStart = content.indexOf(sentence.trim(), sentenceCursor);
            }
            if (candidateWords <= MAX_WORDS) {
                sentenceBuffer = candidate;
                sentenceCursor = sentenceStart + sentenceBuffer.length;
            }
            else {
                pushChunk(sentenceBuffer, sentenceStart);
                sentenceBuffer = sentence.trim();
                sentenceStart = content.indexOf(sentence.trim(), sentenceCursor);
                sentenceCursor = sentenceStart + sentenceBuffer.length;
            }
        }
        if (sentenceBuffer) {
            pushChunk(sentenceBuffer, sentenceStart);
        }
        cursor = sentenceCursor;
        buffer = "";
    }
    flushBuffer();
    return chunks;
}
