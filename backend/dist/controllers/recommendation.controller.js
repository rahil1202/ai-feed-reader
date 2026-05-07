"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommendationController = void 0;
const prisma_1 = require("../config/prisma");
const app_error_1 = require("../utils/app-error");
const recommendation_service_1 = require("../services/recommendation.service");
exports.recommendationController = {
    async rebuildProfile(req, res) {
        const data = await recommendation_service_1.recommendationService.rebuildUserProfile(req.user.id);
        res.json(data);
    },
    async reindexArticle(req, res) {
        const articleId = req.params.articleId;
        const allowed = await prisma_1.prisma.article.findFirst({
            where: {
                id: articleId,
                OR: [
                    { isDiscoverable: true },
                    { savedItems: { some: { userId: req.user.id } } }
                ]
            },
            select: { id: true }
        });
        if (!allowed) {
            throw new app_error_1.AppError(404, "Article not found");
        }
        const data = await recommendation_service_1.recommendationService.reindexArticle(articleId);
        res.json(data);
    }
};
