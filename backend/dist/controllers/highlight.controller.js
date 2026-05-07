"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.highlightController = void 0;
const highlight_service_1 = require("../services/highlight.service");
exports.highlightController = {
    async create(req, res) {
        const highlight = await highlight_service_1.highlightService.create(req.user.id, req.body);
        res.status(201).json(highlight);
    },
    async list(req, res) {
        const highlights = await highlight_service_1.highlightService.list(req.user.id);
        res.json({ items: highlights });
    },
    async review(req, res) {
        const highlight = await highlight_service_1.highlightService.review(req.user.id, req.params.highlightId);
        res.json(highlight);
    }
};
