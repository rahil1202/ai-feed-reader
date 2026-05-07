"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationController = void 0;
const notification_service_1 = require("../services/notification.service");
exports.notificationController = {
    async getPreferences(req, res) {
        const data = await notification_service_1.notificationService.getPreferences(req.user.id);
        res.json(data);
    },
    async updatePreferences(req, res) {
        const data = await notification_service_1.notificationService.updatePreferences(req.user.id, req.body);
        res.json(data);
    },
    async test(req, res) {
        const data = await notification_service_1.notificationService.createTestEvent(req.user.id);
        res.status(201).json(data);
    }
};
