"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.engagementController = void 0;
const engagement_service_1 = require("../services/engagement.service");
exports.engagementController = {
    async getProfile(req, res) {
        const data = await engagement_service_1.engagementService.getProfile(req.user.id);
        res.json(data);
    },
    async getDaily(req, res) {
        const data = await engagement_service_1.engagementService.getDaily(req.user.id, req.query.date);
        res.json(data);
    },
    async startSession(req, res) {
        const data = await engagement_service_1.engagementService.startSession(req.user.id, req.body);
        res.status(201).json(data);
    },
    async endSession(req, res) {
        const data = await engagement_service_1.engagementService.endSession(req.user.id, req.body);
        res.json(data);
    },
    async checkStreak(req, res) {
        const data = await engagement_service_1.engagementService.checkStreak(req.user.id);
        res.json(data);
    },
    async getGoals(req, res) {
        const data = await engagement_service_1.engagementService.getGoals(req.user.id);
        res.json({ items: data });
    },
    async updateGoals(req, res) {
        const data = await engagement_service_1.engagementService.updateGoals(req.user.id, req.body);
        res.json({ items: data });
    },
    async getWeeklyReport(req, res) {
        const data = await engagement_service_1.engagementService.getWeeklyReport(req.user.id, req.query.week_start);
        res.json(data);
    }
};
