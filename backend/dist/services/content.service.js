"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.contentService = void 0;
const axios_1 = __importDefault(require("axios"));
const readability_1 = require("@mozilla/readability");
const crypto_1 = require("crypto");
const promises_1 = require("dns/promises");
const jsdom_1 = require("jsdom");
const path_1 = __importDefault(require("path"));
const pdf_parse_1 = require("pdf-parse");
const net_1 = __importDefault(require("net"));
const prisma_1 = require("../config/prisma");
const env_1 = require("../config/env");
const supabase_1 = require("../config/supabase");
const recommendation_service_1 = require("./recommendation.service");
const app_error_1 = require("../utils/app-error");
const chunk_content_1 = require("../utils/chunk-content");
function estimateMinutes(wordCount) {
    return Math.max(1, Math.ceil(wordCount / 200));
}
function excerpt(content) {
    return content.slice(0, 280).trim();
}
function contentHash(input) {
    return (0, crypto_1.createHash)("sha256").update(input).digest("hex");
}
function isPrivateIp(ip) {
    if (!net_1.default.isIP(ip))
        return true;
    if (ip === "127.0.0.1" || ip === "::1")
        return true;
    if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254."))
        return true;
    if (ip.startsWith("172.")) {
        const secondOctet = Number(ip.split(".")[1] ?? "0");
        if (secondOctet >= 16 && secondOctet <= 31)
            return true;
    }
    if (ip.startsWith("::ffff:")) {
        return isPrivateIp(ip.replace("::ffff:", ""));
    }
    if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:"))
        return true;
    return false;
}
async function assertSafeRemoteUrl(rawUrl) {
    const target = new URL(rawUrl);
    if (!["http:", "https:"].includes(target.protocol)) {
        throw new app_error_1.AppError(400, "Only HTTP and HTTPS URLs are allowed");
    }
    const loweredHost = target.hostname.toLowerCase();
    const blockedHosts = new Set(["localhost", "metadata.google.internal"]);
    if (blockedHosts.has(loweredHost) || loweredHost.endsWith(".local")) {
        throw new app_error_1.AppError(400, "URL host is not allowed");
    }
    const resolved = await (0, promises_1.lookup)(target.hostname, { all: true });
    if (!resolved.length || resolved.some((entry) => isPrivateIp(entry.address))) {
        throw new app_error_1.AppError(400, "URL resolves to a private or blocked address");
    }
    return target;
}
async function createChunks(tx, articleId, title, content) {
    const chunks = (0, chunk_content_1.chunkContent)({ title, content });
    if (!chunks.length) {
        throw new app_error_1.AppError(422, "No chunks could be generated from content");
    }
    await tx.chunk.createMany({
        data: chunks.map((chunk, index) => ({
            articleId,
            sequence: index,
            title: chunk.title,
            content: chunk.content,
            wordCount: chunk.wordCount,
            charStart: chunk.charStart,
            charEnd: chunk.charEnd,
            estimatedSecs: chunk.estimatedSecs
        }))
    });
}
async function createArticleFromExtractedContent(userId, payload) {
    const article = await prisma_1.prisma.$transaction(async (tx) => {
        const wordCount = payload.content.split(/\s+/).filter(Boolean).length;
        const created = await tx.article.create({
            data: {
                sourceType: payload.sourceType,
                status: "READY",
                originalUrl: payload.originalUrl,
                canonicalUrl: payload.canonicalUrl,
                title: payload.title,
                author: payload.author,
                imageUrl: payload.imageUrl,
                content: payload.content,
                excerpt: payload.excerptText ?? excerpt(payload.content),
                wordCount,
                estimatedMins: estimateMinutes(wordCount),
                contentHash: payload.contentHashValue,
                storagePath: payload.storagePath,
                isDiscoverable: payload.isDiscoverable ?? false
            }
        });
        await createChunks(tx, created.id, created.title, created.content);
        await tx.savedItem.create({ data: { userId, articleId: created.id } });
        return created;
    });
    recommendation_service_1.recommendationService.scheduleReindexArticle(article.id);
    recommendation_service_1.recommendationService.scheduleRebuildUserProfile(userId);
    return article;
}
async function finalizeQueuedArticle(articleId, userId, payload) {
    const wordCount = payload.content.split(/\s+/).filter(Boolean).length;
    await prisma_1.prisma.$transaction(async (tx) => {
        await tx.chunk.deleteMany({ where: { articleId } });
        const article = await tx.article.update({
            where: { id: articleId },
            data: {
                status: "READY",
                title: payload.title,
                author: payload.author,
                originalUrl: payload.originalUrl,
                canonicalUrl: payload.canonicalUrl,
                imageUrl: payload.imageUrl,
                content: payload.content,
                excerpt: payload.excerptText ?? excerpt(payload.content),
                storagePath: payload.storagePath,
                wordCount,
                estimatedMins: estimateMinutes(wordCount),
                contentHash: payload.contentHashValue
            }
        });
        await createChunks(tx, article.id, article.title, article.content);
    });
    recommendation_service_1.recommendationService.scheduleReindexArticle(articleId);
    recommendation_service_1.recommendationService.scheduleRebuildUserProfile(userId);
}
exports.contentService = {
    async saveText(userId, payload) {
        const wordCount = payload.content.split(/\s+/).filter(Boolean).length;
        const hash = contentHash(`${payload.title}:${payload.content}`);
        const existing = await prisma_1.prisma.article.findUnique({ where: { contentHash: hash } });
        if (existing) {
            await prisma_1.prisma.savedItem.upsert({
                where: { userId_articleId: { userId, articleId: existing.id } },
                update: {},
                create: { userId, articleId: existing.id }
            });
            return existing;
        }
        return createArticleFromExtractedContent(userId, {
            sourceType: "TEXT",
            title: payload.title,
            author: payload.author,
            content: payload.content,
            excerptText: excerpt(payload.content),
            isDiscoverable: payload.isDiscoverable,
            contentHashValue: hash
        });
    },
    async saveUrl(userId, payload) {
        const safeUrl = await assertSafeRemoteUrl(payload.url);
        const existing = await prisma_1.prisma.article.findFirst({
            where: {
                OR: [{ originalUrl: safeUrl.toString() }, { canonicalUrl: safeUrl.toString() }]
            }
        });
        if (existing) {
            await prisma_1.prisma.savedItem.upsert({
                where: { userId_articleId: { userId, articleId: existing.id } },
                update: {},
                create: { userId, articleId: existing.id }
            });
            return existing;
        }
        const article = await prisma_1.prisma.article.create({
            data: {
                sourceType: "URL",
                status: "PROCESSING",
                title: "Importing article...",
                content: "Article is being processed.",
                excerpt: "Article is being processed.",
                originalUrl: safeUrl.toString(),
                canonicalUrl: safeUrl.toString(),
                isDiscoverable: payload.isDiscoverable ?? false,
                savedItems: {
                    create: { userId }
                },
                ingestionJobs: {
                    create: {
                        userId,
                        type: "URL",
                        payloadJson: {
                            url: safeUrl.toString()
                        }
                    }
                }
            }
        });
        return article;
    },
    async savePdf(userId, file, title, isDiscoverable) {
        if (!file) {
            throw new app_error_1.AppError(400, "PDF file is required");
        }
        if (file.mimetype !== "application/pdf" || path_1.default.extname(file.originalname).toLowerCase() !== ".pdf") {
            throw new app_error_1.AppError(400, "Uploaded file must be a PDF");
        }
        const signature = file.buffer.subarray(0, 4).toString("ascii");
        if (signature !== "%PDF") {
            throw new app_error_1.AppError(400, "Uploaded file is not a valid PDF");
        }
        const filePath = `${userId}/${(0, crypto_1.randomUUID)()}.pdf`;
        const uploadResult = await supabase_1.supabaseAdmin.storage
            .from(env_1.env.SUPABASE_STORAGE_BUCKET)
            .upload(filePath, file.buffer, {
            contentType: file.mimetype,
            upsert: false
        });
        if (uploadResult.error) {
            throw new app_error_1.AppError(500, uploadResult.error.message);
        }
        const article = await prisma_1.prisma.article.create({
            data: {
                sourceType: "PDF",
                status: "PROCESSING",
                title: title ?? file.originalname,
                content: "PDF is being processed.",
                excerpt: "PDF is being processed.",
                storagePath: filePath,
                isDiscoverable: isDiscoverable ?? false,
                savedItems: {
                    create: { userId }
                },
                ingestionJobs: {
                    create: {
                        userId,
                        type: "PDF_STORAGE",
                        payloadJson: { storagePath: filePath, title: title ?? file.originalname }
                    }
                }
            }
        });
        return article;
    },
    async createSignedPdfUpload(userId, filename) {
        const extension = path_1.default.extname(filename).toLowerCase();
        if (extension !== ".pdf") {
            throw new app_error_1.AppError(400, "Only PDF uploads are allowed");
        }
        const storagePath = `${userId}/${(0, crypto_1.randomUUID)()}.pdf`;
        const result = await supabase_1.supabaseAdmin.storage
            .from(env_1.env.SUPABASE_STORAGE_BUCKET)
            .createSignedUploadUrl(storagePath);
        if (result.error) {
            throw new app_error_1.AppError(500, result.error.message);
        }
        return {
            storagePath,
            token: result.data.token,
            signedUrl: `${env_1.env.SUPABASE_URL}/storage/v1/object/upload/sign/${env_1.env.SUPABASE_STORAGE_BUCKET}/${storagePath}?token=${result.data.token}`
        };
    },
    async savePdfFromStorage(userId, payload) {
        if (!payload.storagePath.startsWith(`${userId}/`) || !payload.storagePath.toLowerCase().endsWith(".pdf")) {
            throw new app_error_1.AppError(400, "Invalid storage path");
        }
        return prisma_1.prisma.article.create({
            data: {
                sourceType: "PDF",
                status: "PROCESSING",
                title: payload.title ?? path_1.default.basename(payload.storagePath),
                content: "PDF is being processed.",
                excerpt: "PDF is being processed.",
                storagePath: payload.storagePath,
                isDiscoverable: payload.isDiscoverable ?? false,
                savedItems: {
                    create: { userId }
                },
                ingestionJobs: {
                    create: {
                        userId,
                        type: "PDF_STORAGE",
                        payloadJson: {
                            storagePath: payload.storagePath,
                            title: payload.title ?? path_1.default.basename(payload.storagePath)
                        }
                    }
                }
            }
        });
    },
    async processIngestionJob(jobId) {
        const job = await prisma_1.prisma.ingestionJob.findUnique({
            where: { id: jobId },
            include: {
                article: true
            }
        });
        if (!job || job.status !== "PENDING") {
            return null;
        }
        await prisma_1.prisma.ingestionJob.update({
            where: { id: jobId },
            data: {
                status: "PROCESSING",
                attempts: job.attempts + 1
            }
        });
        try {
            if (job.type === "URL") {
                const payload = job.payloadJson;
                const safeUrl = await assertSafeRemoteUrl(String(payload.url ?? ""));
                const response = await axios_1.default.get(safeUrl.toString(), {
                    responseType: "text",
                    timeout: 10000,
                    maxRedirects: 5,
                    maxContentLength: 2 * 1024 * 1024,
                    maxBodyLength: 2 * 1024 * 1024,
                    headers: { "User-Agent": "DeepScrollBot/1.0" }
                });
                const contentTypeHeader = String(response.headers["content-type"] ?? "").toLowerCase();
                if (!contentTypeHeader.includes("text/html") && !contentTypeHeader.includes("application/xhtml+xml")) {
                    throw new app_error_1.AppError(422, "URL did not return HTML content");
                }
                const dom = new jsdom_1.JSDOM(response.data, { url: safeUrl.toString() });
                const imageUrl = dom.window.document
                    .querySelector('meta[property="og:image"], meta[name="twitter:image"]')
                    ?.getAttribute("content") ?? null;
                const parsed = new readability_1.Readability(dom.window.document).parse();
                if (!parsed?.textContent?.trim()) {
                    throw new app_error_1.AppError(422, "Failed to parse readable content from URL");
                }
                const content = parsed.textContent.trim();
                const canonicalUrl = response.request?.res?.responseUrl ?? safeUrl.toString();
                await assertSafeRemoteUrl(canonicalUrl);
                await finalizeQueuedArticle(job.articleId, job.userId, {
                    title: parsed.title ?? "Untitled article",
                    author: parsed.byline ?? null,
                    originalUrl: safeUrl.toString(),
                    canonicalUrl,
                    imageUrl,
                    content,
                    excerptText: parsed.excerpt ?? excerpt(content),
                    contentHashValue: contentHash(`${parsed.title}:${content}`)
                });
            }
            if (job.type === "PDF_STORAGE") {
                const payload = job.payloadJson;
                const storagePath = String(payload.storagePath ?? "");
                if (!storagePath.startsWith(`${job.userId}/`) || !storagePath.toLowerCase().endsWith(".pdf")) {
                    throw new app_error_1.AppError(400, "Invalid storage path");
                }
                const download = await supabase_1.supabaseAdmin.storage
                    .from(env_1.env.SUPABASE_STORAGE_BUCKET)
                    .download(storagePath);
                if (download.error) {
                    throw new app_error_1.AppError(404, "Uploaded PDF not found");
                }
                const buffer = Buffer.from(await download.data.arrayBuffer());
                const signature = buffer.subarray(0, 4).toString("ascii");
                if (signature !== "%PDF") {
                    throw new app_error_1.AppError(400, "Stored file is not a valid PDF");
                }
                const parser = new pdf_parse_1.PDFParse({ data: buffer });
                const parsedPdf = await parser.getText();
                await parser.destroy();
                const pdfText = parsedPdf.text?.trim();
                if (!pdfText) {
                    throw new app_error_1.AppError(422, "Unable to extract text from uploaded PDF");
                }
                await finalizeQueuedArticle(job.articleId, job.userId, {
                    title: payload.title ?? path_1.default.basename(storagePath),
                    content: pdfText,
                    excerptText: excerpt(pdfText),
                    storagePath,
                    contentHashValue: contentHash(`${payload.title ?? path_1.default.basename(storagePath)}:${pdfText}`)
                });
            }
            await prisma_1.prisma.ingestionJob.update({
                where: { id: jobId },
                data: {
                    status: "COMPLETED",
                    errorMessage: null
                }
            });
            return { success: true };
        }
        catch (error) {
            await prisma_1.prisma.article.update({
                where: { id: job.articleId },
                data: {
                    status: "FAILED"
                }
            });
            await prisma_1.prisma.ingestionJob.update({
                where: { id: jobId },
                data: {
                    status: "FAILED",
                    errorMessage: error instanceof Error ? error.message : "Ingestion failed"
                }
            });
            throw error;
        }
    }
};
