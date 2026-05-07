import axios from "axios";
import { Readability } from "@mozilla/readability";
import { createHash, randomUUID } from "crypto";
import { lookup } from "dns/promises";
import { Prisma } from "@prisma/client";
import { JSDOM } from "jsdom";
import path from "path";
import { PDFParse } from "pdf-parse";
import net from "net";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { supabaseAdmin } from "../config/supabase";
import { recommendationService } from "./recommendation.service";
import { AppError } from "../utils/app-error";
import { chunkContent } from "../utils/chunk-content";

function estimateMinutes(wordCount: number) {
  return Math.max(1, Math.ceil(wordCount / 200));
}

function excerpt(content: string) {
  return content.slice(0, 280).trim();
}

function contentHash(input: string) {
  return createHash("sha256").update(input).digest("hex");
}

function isPrivateIp(ip: string) {
  if (!net.isIP(ip)) return true;
  if (ip === "127.0.0.1" || ip === "::1") return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("169.254.")) return true;
  if (ip.startsWith("172.")) {
    const secondOctet = Number(ip.split(".")[1] ?? "0");
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }
  if (ip.startsWith("::ffff:")) {
    return isPrivateIp(ip.replace("::ffff:", ""));
  }
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) return true;
  return false;
}

async function assertSafeRemoteUrl(rawUrl: string) {
  const target = new URL(rawUrl);
  if (!["http:", "https:"].includes(target.protocol)) {
    throw new AppError(400, "Only HTTP and HTTPS URLs are allowed");
  }

  const loweredHost = target.hostname.toLowerCase();
  const blockedHosts = new Set(["localhost", "metadata.google.internal"]);
  if (blockedHosts.has(loweredHost) || loweredHost.endsWith(".local")) {
    throw new AppError(400, "URL host is not allowed");
  }

  const resolved = await lookup(target.hostname, { all: true });
  if (!resolved.length || resolved.some((entry) => isPrivateIp(entry.address))) {
    throw new AppError(400, "URL resolves to a private or blocked address");
  }

  return target;
}

async function createChunks(
  tx: Prisma.TransactionClient,
  articleId: string,
  title: string,
  content: string
) {
  const chunks = chunkContent({ title, content });
  if (!chunks.length) {
    throw new AppError(422, "No chunks could be generated from content");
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

async function createArticleFromExtractedContent(
  userId: string,
  payload: {
    sourceType: "TEXT" | "URL" | "PDF";
    title: string;
    content: string;
    author?: string | null;
    excerptText?: string | null;
    originalUrl?: string;
    canonicalUrl?: string;
    imageUrl?: string | null;
    storagePath?: string;
    isDiscoverable?: boolean;
    contentHashValue: string;
  }
) {
  const article = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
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

  recommendationService.scheduleReindexArticle(article.id);
  recommendationService.scheduleRebuildUserProfile(userId);
  return article;
}

async function finalizeQueuedArticle(
  articleId: string,
  userId: string,
  payload: {
    title: string;
    content: string;
    author?: string | null;
    excerptText?: string | null;
    originalUrl?: string;
    canonicalUrl?: string;
    imageUrl?: string | null;
    storagePath?: string;
    contentHashValue: string;
  }
) {
  const wordCount = payload.content.split(/\s+/).filter(Boolean).length;

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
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

  recommendationService.scheduleReindexArticle(articleId);
  recommendationService.scheduleRebuildUserProfile(userId);
}

export const contentService = {
  async saveText(userId: string, payload: { title: string; content: string; author?: string; isDiscoverable?: boolean }) {
    const wordCount = payload.content.split(/\s+/).filter(Boolean).length;
    const hash = contentHash(`${payload.title}:${payload.content}`);

    const existing = await prisma.article.findUnique({ where: { contentHash: hash } });
    if (existing) {
      await prisma.savedItem.upsert({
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

  async saveUrl(userId: string, payload: { url: string; isDiscoverable?: boolean }) {
    const safeUrl = await assertSafeRemoteUrl(payload.url);
    const existing = await prisma.article.findFirst({
      where: {
        OR: [{ originalUrl: safeUrl.toString() }, { canonicalUrl: safeUrl.toString() }]
      }
    });

    if (existing) {
      await prisma.savedItem.upsert({
        where: { userId_articleId: { userId, articleId: existing.id } },
        update: {},
        create: { userId, articleId: existing.id }
      });
      return existing;
    }

    const article = await prisma.article.create({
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

  async savePdf(userId: string, file: Express.Multer.File | undefined, title?: string, isDiscoverable?: boolean) {
    if (!file) {
      throw new AppError(400, "PDF file is required");
    }
    if (file.mimetype !== "application/pdf" || path.extname(file.originalname).toLowerCase() !== ".pdf") {
      throw new AppError(400, "Uploaded file must be a PDF");
    }
    const signature = file.buffer.subarray(0, 4).toString("ascii");
    if (signature !== "%PDF") {
      throw new AppError(400, "Uploaded file is not a valid PDF");
    }

    const filePath = `${userId}/${randomUUID()}.pdf`;
    const uploadResult = await supabaseAdmin.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false
      });

    if (uploadResult.error) {
      throw new AppError(500, uploadResult.error.message);
    }

    const article = await prisma.article.create({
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

  async createSignedPdfUpload(userId: string, filename: string) {
    const extension = path.extname(filename).toLowerCase();
    if (extension !== ".pdf") {
      throw new AppError(400, "Only PDF uploads are allowed");
    }

    const storagePath = `${userId}/${randomUUID()}.pdf`;
    const result = await supabaseAdmin.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .createSignedUploadUrl(storagePath);

    if (result.error) {
      throw new AppError(500, result.error.message);
    }

    return {
      storagePath,
      token: result.data.token,
      signedUrl: `${env.SUPABASE_URL}/storage/v1/object/upload/sign/${env.SUPABASE_STORAGE_BUCKET}/${storagePath}?token=${result.data.token}`
    };
  },

  async savePdfFromStorage(userId: string, payload: { storagePath: string; title?: string; isDiscoverable?: boolean }) {
    if (!payload.storagePath.startsWith(`${userId}/`) || !payload.storagePath.toLowerCase().endsWith(".pdf")) {
      throw new AppError(400, "Invalid storage path");
    }

    return prisma.article.create({
      data: {
        sourceType: "PDF",
        status: "PROCESSING",
        title: payload.title ?? path.basename(payload.storagePath),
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
              title: payload.title ?? path.basename(payload.storagePath)
            }
          }
        }
      }
    });
  },

  async processIngestionJob(jobId: string) {
    const job = await prisma.ingestionJob.findUnique({
      where: { id: jobId },
      include: {
        article: true
      }
    });

    if (!job || job.status !== "PENDING") {
      return null;
    }

    await prisma.ingestionJob.update({
      where: { id: jobId },
      data: {
        status: "PROCESSING",
        attempts: job.attempts + 1
      }
    });

    try {
      if (job.type === "URL") {
        const payload = job.payloadJson as { url?: string };
        const safeUrl = await assertSafeRemoteUrl(String(payload.url ?? ""));
        const response = await axios.get<string>(safeUrl.toString(), {
          responseType: "text",
          timeout: 10000,
          maxRedirects: 5,
          maxContentLength: 2 * 1024 * 1024,
          maxBodyLength: 2 * 1024 * 1024,
          headers: { "User-Agent": "DeepScrollBot/1.0" }
        });

        const contentTypeHeader = String(response.headers["content-type"] ?? "").toLowerCase();
        if (!contentTypeHeader.includes("text/html") && !contentTypeHeader.includes("application/xhtml+xml")) {
          throw new AppError(422, "URL did not return HTML content");
        }

        const dom = new JSDOM(response.data, { url: safeUrl.toString() });
        const imageUrl =
          dom.window.document
            .querySelector('meta[property="og:image"], meta[name="twitter:image"]')
            ?.getAttribute("content") ?? null;
        const parsed = new Readability(dom.window.document).parse();

        if (!parsed?.textContent?.trim()) {
          throw new AppError(422, "Failed to parse readable content from URL");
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
        const payload = job.payloadJson as { storagePath?: string; title?: string };
        const storagePath = String(payload.storagePath ?? "");
        if (!storagePath.startsWith(`${job.userId}/`) || !storagePath.toLowerCase().endsWith(".pdf")) {
          throw new AppError(400, "Invalid storage path");
        }

        const download = await supabaseAdmin.storage
          .from(env.SUPABASE_STORAGE_BUCKET)
          .download(storagePath);

        if (download.error) {
          throw new AppError(404, "Uploaded PDF not found");
        }

        const buffer = Buffer.from(await download.data.arrayBuffer());
        const signature = buffer.subarray(0, 4).toString("ascii");
        if (signature !== "%PDF") {
          throw new AppError(400, "Stored file is not a valid PDF");
        }

        const parser = new PDFParse({ data: buffer });
        const parsedPdf = await parser.getText();
        await parser.destroy();
        const pdfText = parsedPdf.text?.trim();
        if (!pdfText) {
          throw new AppError(422, "Unable to extract text from uploaded PDF");
        }

        await finalizeQueuedArticle(job.articleId, job.userId, {
          title: payload.title ?? path.basename(storagePath),
          content: pdfText,
          excerptText: excerpt(pdfText),
          storagePath,
          contentHashValue: contentHash(`${payload.title ?? path.basename(storagePath)}:${pdfText}`)
        });
      }

      await prisma.ingestionJob.update({
        where: { id: jobId },
        data: {
          status: "COMPLETED",
          errorMessage: null
        }
      });

      return { success: true };
    } catch (error) {
      await prisma.article.update({
        where: { id: job.articleId },
        data: {
          status: "FAILED"
        }
      });
      await prisma.ingestionJob.update({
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
