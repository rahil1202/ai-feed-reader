"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.quoteController = void 0;
const quote_service_1 = require("../services/quote.service");
exports.quoteController = {
    async create(req, res) {
        const data = await quote_service_1.quoteService.create(req.user.id, req.body);
        res.status(201).json(data);
    },
    async list(req, res) {
        const data = await quote_service_1.quoteService.list(req.user.id);
        res.json({ items: data });
    },
    async update(req, res) {
        const data = await quote_service_1.quoteService.update(req.user.id, req.params.quoteId, req.body);
        res.json(data);
    },
    async remove(req, res) {
        const data = await quote_service_1.quoteService.remove(req.user.id, req.params.quoteId);
        res.json(data);
    }
};
