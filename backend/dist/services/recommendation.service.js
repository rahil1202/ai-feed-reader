"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommendationService = void 0;
const cache_1 = require("../config/cache");
const prisma_1 = require("../config/prisma");
const app_error_1 = require("../utils/app-error");
const nlp_service_1 = require("./nlp.service");
const scheduledProfileRebuilds = new Map();
const scheduledArticleReindexes = new Map();
function encodeCursor(createdAt, id) {
    return Buffer.from(JSON.stringify({ createdAt: createdAt.toISOString(), id })).toString("base64");
}
function decodeCursor(cursor) {
    if (!cursor)
        return null;
    try {
        const parsed = JSON.parse(Buffer.from(cursor, "base64").toString("utf8"));
        if (typeof parsed?.createdAt !== "string" || typeof parsed?.id !== "string") {
            throw new Error("Invalid cursor payload");
        }
        const createdAt = new Date(parsed.createdAt);
        if (Number.isNaN(createdAt.getTime())) {
            throw new Error("Invalid cursor date");
        }
        return { createdAt, id: parsed.id };
    }
    catch {
        throw new app_error_1.AppError(400, "Invalid feed cursor");
    }
}
function parseEmbedding(value) {
    return Array.isArray(value) ? value.map((item) => Number(item)) : [];
}
function parseTopicWeights(value) {
    if (!Array.isArray(value))
        return [];
    return value
        .map((item) => {
        if (typeof item !== "object" || item === null)
            return null;
        const record = item;
        return {
            topic: String(record.topic ?? ""),
            score: Number(record.score ?? 0)
        };
    })
        .filter((item) => Boolean(item?.topic));
}
function normalizeScore(value, max = 1) {
    return Math.max(0, Math.min(max, value)) / max;
}
async function buildUserRecommendationProfile(userId) {
    const [interests, positiveEvents, highlightedArticles] = await Promise.all([
        prisma_1.prisma.interest.findMany({ where: { userId }, orderBy: { weight: "desc" }, take: 10 }),
        prisma_1.prisma.feedEvent.findMany({
            where: {
                userId,
                eventType: { in: ["COMPLETE", "HIGHLIGHT", "SAVE"] }
            },
            orderBy: { createdAt: "desc" },
            take: 30,
            include: {
                article: {
                    include: { feature: true }
                }
            }
        }),
        prisma_1.prisma.highlight.findMany({
            where: { userId },
            orderBy: { createdAt: "desc" },
            take: 20,
            include: {
                article: {
                    include: { feature: true }
                }
            }
        })
    ]);
    const explicitTopics = interests.map((item) => ({
        topic: item.topic,
        score: Number(item.weight.toFixed(4))
    }));
    const topicWeightMap = new Map();
    for (const item of explicitTopics) {
        topicWeightMap.set(item.topic, (topicWeightMap.get(item.topic) ?? 0) + item.score);
    }
    const embeddings = positiveEvents.map((event) => ({
        embedding: parseEmbedding(event.article.feature?.embeddingJson),
        weight: event.eventType === "COMPLETE" ? 1 : event.eventType === "HIGHLIGHT" ? 1.2 : 1.1
    }));
    for (const highlight of highlightedArticles) {
        const topics = parseTopicWeights(highlight.article.feature?.topicsJson);
        for (const topic of topics) {
            topicWeightMap.set(topic.topic, (topicWeightMap.get(topic.topic) ?? 0) + topic.score * 1.5);
        }
    }
    const implicitTopics = [...topicWeightMap.entries()]
        .map(([topic, score]) => ({ topic, score: Number(score.toFixed(4)) }))
        .sort((left, right) => right.score - left.score)
        .slice(0, 8);
    const embedding = nlp_service_1.nlpService.mergeEmbeddings(embeddings.length ? embeddings : [{ embedding: new Array(32).fill(0), weight: 1 }]);
    const recentEmbedding = nlp_service_1.nlpService.mergeEmbeddings(embeddings.slice(0, 10));
    return prisma_1.prisma.userRecommendationProfile.upsert({
        where: { userId },
        update: {
            explicitTopicsJson: explicitTopics,
            implicitTopicsJson: implicitTopics,
            embeddingJson: embedding,
            recentEmbeddingJson: recentEmbedding
        },
        create: {
            userId,
            explicitTopicsJson: explicitTopics,
            implicitTopicsJson: implicitTopics,
            embeddingJson: embedding,
            recentEmbeddingJson: recentEmbedding
        }
    });
}
function computeInterestScore(userTopics, articleTopics) {
    if (!userTopics.length || !articleTopics.length)
        return 0;
    const lookup = new Map(userTopics.map((item) => [item.topic, item.score]));
    const raw = articleTopics.reduce((sum, item) => sum + (lookup.get(item.topic) ?? 0) * item.score, 0);
    return normalizeScore(raw, 5);
}
function computeRecencyScore(createdAt) {
    const ageDays = (Date.now() - createdAt.getTime()) / 86400000;
    return Math.exp(-ageDays / 14);
}
function computeSeenPenalty(seenIds, articleId) {
    return seenIds.has(articleId) ? 1 : 0;
}
function computeFatiguePenalty(recentTopics, articleTopics) {
    const overlap = articleTopics.filter((topic) => recentTopics.has(topic.topic)).length;
    return normalizeScore(overlap, 3);
}
exports.recommendationService = {
    scheduleReindexArticle(articleId, delayMs = 1500) {
        const existing = scheduledArticleReindexes.get(articleId);
        if (existing) {
            clearTimeout(existing);
        }
        const handle = setTimeout(() => {
            scheduledArticleReindexes.delete(articleId);
            void this.reindexArticle(articleId).catch(() => undefined);
        }, delayMs);
        scheduledArticleReindexes.set(articleId, handle);
    },
    scheduleRebuildUserProfile(userId, delayMs = 1500) {
        const existing = scheduledProfileRebuilds.get(userId);
        if (existing) {
            clearTimeout(existing);
        }
        const handle = setTimeout(() => {
            scheduledProfileRebuilds.delete(userId);
            void this.rebuildUserProfile(userId).catch(() => undefined);
        }, delayMs);
        scheduledProfileRebuilds.set(userId, handle);
    },
    async reindexArticle(articleId) {
        const article = await prisma_1.prisma.article.findUniqueOrThrow({
            where: { id: articleId },
            include: {
                chunks: { orderBy: { sequence: "asc" } }
            }
        });
        const extracted = nlp_service_1.nlpService.extract(`${article.title}\n${article.excerpt ?? ""}\n${article.content}`);
        const [completeCount, viewCount, highlightCount, saveCount] = await Promise.all([
            prisma_1.prisma.feedEvent.count({ where: { articleId, eventType: "COMPLETE" } }),
            prisma_1.prisma.feedEvent.count({ where: { articleId, eventType: { in: ["VIEW", "IMPRESSION"] } } }),
            prisma_1.prisma.highlight.count({ where: { articleId } }),
            prisma_1.prisma.savedItem.count({ where: { articleId } })
        ]);
        const completionScore = viewCount ? completeCount / Math.max(1, viewCount) : 0;
        const engagementScore = normalizeScore(highlightCount * 0.2 + saveCount * 0.1 + completeCount * 0.05, 5);
        const popularityScore = normalizeScore(completeCount * 0.2 + highlightCount * 0.3 + saveCount * 0.2, 10);
        const qualityScore = 0.45 * completionScore + 0.35 * engagementScore + 0.2 * popularityScore;
        const feature = await prisma_1.prisma.articleFeature.upsert({
            where: { articleId },
            update: {
                topicsJson: extracted.topics,
                keywordsJson: extracted.keywords,
                embeddingJson: extracted.embedding,
                popularityScore,
                completionScore,
                engagementScore,
                qualityScore
            },
            create: {
                articleId,
                topicsJson: extracted.topics,
                keywordsJson: extracted.keywords,
                embeddingJson: extracted.embedding,
                popularityScore,
                completionScore,
                engagementScore,
                qualityScore
            }
        });
        const peerArticles = await prisma_1.prisma.articleFeature.findMany({
            where: { articleId: { not: articleId } },
            take: 100
        });
        const similarities = peerArticles
            .map((peer) => ({
            similarArticleId: peer.articleId,
            score: (0, nlp_service_1.cosineSimilarity)(extracted.embedding, parseEmbedding(peer.embeddingJson))
        }))
            .filter((item) => item.score > 0.45)
            .sort((left, right) => right.score - left.score)
            .slice(0, 10);
        await prisma_1.prisma.articleSimilarity.deleteMany({ where: { articleId } });
        if (similarities.length) {
            await prisma_1.prisma.articleSimilarity.createMany({
                data: similarities.map((item) => ({
                    articleId,
                    similarArticleId: item.similarArticleId,
                    score: item.score
                }))
            });
        }
        return feature;
    },
    async rebuildUserProfile(userId) {
        const profile = await buildUserRecommendationProfile(userId);
        await cache_1.cache.del(`discover:${userId}:root`);
        return profile;
    },
    async getDiscoverFeed(userId, limit, cursor) {
        const cacheKey = cursor ? `discover:${userId}:${cursor}` : `discover:${userId}:root`;
        const cached = await cache_1.cache.get(cacheKey);
        if (cached) {
            return JSON.parse(cached);
        }
        const decoded = decodeCursor(cursor);
        const [profile, recentEvents] = await Promise.all([
            buildUserRecommendationProfile(userId),
            prisma_1.prisma.feedEvent.findMany({
                where: { userId, feedType: "DISCOVER" },
                orderBy: { createdAt: "desc" },
                take: 20,
                include: {
                    article: {
                        include: { feature: true }
                    }
                }
            })
        ]);
        const seenIds = new Set(recentEvents.map((event) => event.articleId));
        const recentTopics = new Set(recentEvents.flatMap((event) => parseTopicWeights(event.article.feature?.topicsJson).map((topic) => topic.topic)));
        const explicitTopics = parseTopicWeights(profile.explicitTopicsJson);
        const implicitTopics = parseTopicWeights(profile.implicitTopicsJson);
        const mergedTopics = [...explicitTopics, ...implicitTopics];
        const userEmbedding = parseEmbedding(profile.embeddingJson);
        const recentEmbedding = parseEmbedding(profile.recentEmbeddingJson);
        const candidates = await prisma_1.prisma.article.findMany({
            where: {
                isDiscoverable: true,
                status: "READY",
                savedItems: { none: { userId } },
                feature: { isNot: null },
                ...(decoded
                    ? {
                        OR: [
                            { createdAt: { lt: decoded.createdAt } },
                            { createdAt: decoded.createdAt, id: { lt: decoded.id } }
                        ]
                    }
                    : {})
            },
            include: {
                chunks: {
                    orderBy: { sequence: "asc" },
                    take: 1
                },
                feature: true
            },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit * 6
        });
        const ranked = candidates
            .map((article) => {
            const articleTopics = parseTopicWeights(article.feature?.topicsJson);
            const articleEmbedding = parseEmbedding(article.feature?.embeddingJson);
            const interestScore = computeInterestScore(mergedTopics, articleTopics);
            const similarityScore = normalizeScore((0, nlp_service_1.cosineSimilarity)(userEmbedding, articleEmbedding));
            const completionScore = article.feature?.completionScore ?? normalizeScore(1 / Math.max(1, article.estimatedMins), 1);
            const engagementScore = article.feature?.engagementScore ?? 0;
            const popularityScore = article.feature?.popularityScore ?? 0;
            const recencyScore = computeRecencyScore(article.createdAt);
            const diversityScore = 1 - normalizeScore((0, nlp_service_1.cosineSimilarity)(recentEmbedding, articleEmbedding));
            const fatiguePenalty = computeFatiguePenalty(recentTopics, articleTopics);
            const seenPenalty = computeSeenPenalty(seenIds, article.id);
            const rankScore = 0.28 * interestScore +
                0.2 * similarityScore +
                0.18 * completionScore +
                0.14 * engagementScore +
                0.1 * popularityScore +
                0.06 * recencyScore +
                0.04 * diversityScore -
                0.08 * fatiguePenalty -
                0.1 * seenPenalty;
            return {
                ...article,
                rankScore
            };
        })
            .sort((left, right) => right.rankScore - left.rankScore)
            .slice(0, limit + 1);
        const hasMore = ranked.length > limit;
        const items = hasMore ? ranked.slice(0, limit) : ranked;
        const nextCursor = hasMore ? encodeCursor(items[items.length - 1].createdAt, items[items.length - 1].id) : null;
        const payload = { items, nextCursor };
        await cache_1.cache.set(cacheKey, JSON.stringify(payload), 300);
        return payload;
    }
};
