"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.profileController = void 0;
const profile_service_1 = require("../services/profile.service");
exports.profileController = {
    async getProfile(req, res) {
        const profile = await profile_service_1.profileService.getProfile(req.user.id);
        res.json(profile);
    },
    async updateProfile(req, res) {
        const profile = await profile_service_1.profileService.updateProfile(req.user.id, req.body);
        res.json(profile);
    },
    async replaceInterests(req, res) {
        const interests = await profile_service_1.profileService.replaceInterests(req.user.id, req.body.interests);
        res.json({ interests });
    },
    async getLibrary(req, res) {
        const library = await profile_service_1.profileService.getLibrary(req.user.id);
        res.json({ items: library });
    }
};
