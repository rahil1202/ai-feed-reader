"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookmarkController = void 0;
const bookmark_service_1 = require("../services/bookmark.service");
exports.bookmarkController = {
    async create(req, res) {
        const bookmark = await bookmark_service_1.bookmarkService.create(req.user.id, req.body.articleId);
        res.status(201).json(bookmark);
    },
    async list(req, res) {
        const items = await bookmark_service_1.bookmarkService.list(req.user.id);
        res.json({ items });
    },
    async remove(req, res) {
        const result = await bookmark_service_1.bookmarkService.remove(req.user.id, req.params.articleId);
        res.json(result);
    }
};
