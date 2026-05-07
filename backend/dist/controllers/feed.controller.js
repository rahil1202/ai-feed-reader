"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.feedController = void 0;
const feed_service_1 = require("../services/feed.service");
exports.feedController = {
    async libraryFeed(req, res) {
        const data = await feed_service_1.feedService.getLibraryFeed({
            userId: req.user.id,
            limit: Number(req.query.limit ?? 10),
            cursor: req.query.cursor
        });
        res.json(data);
    },
    async discoverFeed(req, res) {
        const data = await feed_service_1.feedService.getDiscoverFeed({
            userId: req.user.id,
            limit: Number(req.query.limit ?? 10),
            cursor: req.query.cursor
        });
        res.json(data);
    },
    async logEvent(req, res) {
        const { articleId, chunkId, feedType, dwellMs, eventType } = req.body;
        const event = await feed_service_1.feedService.logEvent(req.user.id, {
            articleId,
            chunkId,
            feedType,
            dwellMs,
            eventType: eventType ?? "IMPRESSION"
        });
        res.status(201).json(event);
    }
};
