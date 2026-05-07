"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mascotController = void 0;
const mascot_service_1 = require("../services/mascot.service");
exports.mascotController = {
    async getProgress(req, res) {
        const data = await mascot_service_1.mascotService.getProgress(req.user.id);
        res.json(data);
    }
};
