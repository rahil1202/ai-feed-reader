"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.offlineController = void 0;
const offline_service_1 = require("../services/offline.service");
exports.offlineController = {
    async getBundle(req, res) {
        const data = await offline_service_1.offlineService.getBundle(req.user.id);
        res.json(data);
    },
    async sync(req, res) {
        const data = await offline_service_1.offlineService.sync(req.user.id, req.body.events);
        res.json(data);
    }
};
