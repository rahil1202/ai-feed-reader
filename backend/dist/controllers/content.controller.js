"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.contentController = exports.pdfUploadMiddleware = void 0;
const path_1 = __importDefault(require("path"));
const multer_1 = __importDefault(require("multer"));
const app_error_1 = require("../utils/app-error");
const content_service_1 = require("../services/content.service");
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 20 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
        const extension = path_1.default.extname(file.originalname).toLowerCase();
        const isPdf = file.mimetype === "application/pdf" && extension === ".pdf";
        if (!isPdf) {
            callback(new app_error_1.AppError(400, "Only PDF uploads are allowed"));
            return;
        }
        callback(null, true);
    }
});
exports.pdfUploadMiddleware = upload.single("file");
exports.contentController = {
    async createSignedPdfUpload(req, res) {
        const result = await content_service_1.contentService.createSignedPdfUpload(req.user.id, req.body.filename);
        res.status(201).json(result);
    },
    async saveUrl(req, res) {
        const article = await content_service_1.contentService.saveUrl(req.user.id, req.body);
        res.status(201).json(article);
    },
    async saveText(req, res) {
        const article = await content_service_1.contentService.saveText(req.user.id, req.body);
        res.status(201).json(article);
    },
    async savePdf(req, res) {
        const file = req.file;
        const article = await content_service_1.contentService.savePdf(req.user.id, file, req.body.title, req.body.isDiscoverable === "true");
        res.status(201).json(article);
    },
    async savePdfFromStorage(req, res) {
        const article = await content_service_1.contentService.savePdfFromStorage(req.user.id, req.body);
        res.status(201).json(article);
    }
};
