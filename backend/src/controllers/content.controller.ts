import { Request, Response } from "express";
import path from "path";
import multer from "multer";
import { AppError } from "../utils/app-error";
import { contentService } from "../services/content.service";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const isPdf = file.mimetype === "application/pdf" && extension === ".pdf";
    if (!isPdf) {
      callback(new AppError(400, "Only PDF uploads are allowed"));
      return;
    }
    callback(null, true);
  }
});

export const pdfUploadMiddleware = upload.single("file");

export const contentController = {
  async createSignedPdfUpload(req: Request, res: Response) {
    const result = await contentService.createSignedPdfUpload(req.user!.id, req.body.filename);
    res.status(201).json(result);
  },

  async saveUrl(req: Request, res: Response) {
    const article = await contentService.saveUrl(req.user!.id, req.body);
    res.status(201).json(article);
  },

  async saveText(req: Request, res: Response) {
    const article = await contentService.saveText(req.user!.id, req.body);
    res.status(201).json(article);
  },

  async savePdf(req: Request, res: Response) {
    const file = (req as Request & { file?: Express.Multer.File }).file;
    const article = await contentService.savePdf(
      req.user!.id,
      file,
      req.body.title,
      req.body.isDiscoverable === "true"
    );
    res.status(201).json(article);
  },

  async savePdfFromStorage(req: Request, res: Response) {
    const article = await contentService.savePdfFromStorage(req.user!.id, req.body);
    res.status(201).json(article);
  }
};
