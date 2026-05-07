"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nlpService = void 0;
exports.cosineSimilarity = cosineSimilarity;
const TOPIC_KEYWORDS = {
    ai: ["ai", "artificial", "machine", "learning", "llm", "model", "neural"],
    science: ["science", "research", "experiment", "physics", "biology", "chemistry"],
    startups: ["startup", "founder", "venture", "product", "growth", "market"],
    philosophy: ["philosophy", "ethics", "meaning", "stoic", "metaphysics", "existential"],
    psychology: ["psychology", "mind", "behavior", "habit", "cognitive", "emotion"],
    history: ["history", "historical", "century", "empire", "war", "civilization"],
    technology: ["technology", "software", "internet", "device", "platform", "engineering"]
};
const STOP_WORDS = new Set([
    "the", "a", "an", "and", "or", "to", "of", "in", "is", "it", "that", "for", "on", "with", "as", "this",
    "by", "from", "at", "be", "are", "was", "were", "but", "if", "then", "than", "into", "about", "their",
    "there", "them", "they", "you", "your", "our", "has", "have", "had", "not", "can", "will", "would"
]);
function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}
function normalize(vector) {
    const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
    if (!magnitude)
        return vector;
    return vector.map((value) => value / magnitude);
}
function cosineSimilarity(a, b) {
    if (!a.length || !b.length || a.length !== b.length)
        return 0;
    let sum = 0;
    for (let index = 0; index < a.length; index += 1) {
        sum += a[index] * b[index];
    }
    return sum;
}
exports.nlpService = {
    extract(text) {
        const tokens = tokenize(text);
        const tokenCounts = new Map();
        for (const token of tokens) {
            tokenCounts.set(token, (tokenCounts.get(token) ?? 0) + 1);
        }
        const topics = Object.entries(TOPIC_KEYWORDS)
            .map(([topic, keywords]) => {
            const hits = keywords.reduce((sum, keyword) => sum + (tokenCounts.get(keyword) ?? 0), 0);
            const score = tokens.length ? hits / Math.max(4, tokens.length * 0.04) : 0;
            return { topic, score: Number(Math.min(1, score).toFixed(4)) };
        })
            .filter((item) => item.score > 0)
            .sort((left, right) => right.score - left.score)
            .slice(0, 5);
        const keywords = [...tokenCounts.entries()]
            .sort((left, right) => right[1] - left[1])
            .slice(0, 12)
            .map(([token]) => token);
        const vector = new Array(32).fill(0);
        for (const token of tokens) {
            let hash = 0;
            for (let index = 0; index < token.length; index += 1) {
                hash = (hash * 31 + token.charCodeAt(index)) >>> 0;
            }
            vector[hash % vector.length] += 1;
        }
        return {
            topics,
            keywords,
            embedding: normalize(vector)
        };
    },
    mergeEmbeddings(items) {
        const base = new Array(32).fill(0);
        if (!items.length)
            return base;
        for (const item of items) {
            for (let index = 0; index < base.length; index += 1) {
                base[index] += (item.embedding[index] ?? 0) * item.weight;
            }
        }
        return normalize(base);
    }
};
