import { generateEmbedding } from "../services/gemini.js";
import "dotenv/config";
import { Router } from "express";
import multer from "multer";
import { PDFParse } from "pdf-parse";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import db from "../database.js";
import { authenticateToken } from "../middleware/auth.js";

const router = Router();

const uploadDirectory = path.resolve(process.cwd(), "uploads");

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory);
  },
  filename: (_req, _file, callback) => {
    callback(null, `${randomUUID()}.pdf`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype !== "application/pdf") {
      return callback(new Error("Only PDF files are allowed"));
    }

    callback(null, true);
  },
});

router.post(
  "/upload",
  authenticateToken,
  upload.single("file"),
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a PDF file",
      });
    }

    const documentId = randomUUID();
    let parser: PDFParse | undefined;

    try {
      const fileHeader = fs
        .readFileSync(req.file.path)
        .subarray(0, 5)
        .toString();

      if (fileHeader !== "%PDF-") {
        fs.unlinkSync(req.file.path);

        return res.status(400).json({
          message: "Invalid PDF file. Please upload a genuine PDF.",
        });
      }

      parser = new PDFParse({
        data: fs.readFileSync(req.file.path),
      });

      const result = await parser.getText();

      if (!result.text.trim()) {
        throw new Error("No readable text found in this PDF");
      }

      db.prepare(
        `
        INSERT INTO documents
        (id, user_id, filename, file_path, status)
        VALUES (?, ?, ?, ?, ?)
      `,
      ).run(
        documentId,
        req.userId,
        req.file.originalname,
        req.file.path,
        "completed",
      );

      const chunkSize = 1000;
      const overlap = 150;

      const insertChunk = db.prepare(`
        INSERT INTO chunks
        (id, document_id, content,embedding)
        VALUES (?, ?, ?,?)
      `);

      for (
        let start = 0;
        start < result.text.length;
        start += chunkSize - overlap
      ) {
        const content = result.text.slice(start, start + chunkSize);

        const embedding = await generateEmbedding(
          content,
          "RETRIEVAL_DOCUMENT",
        );

        insertChunk.run(
          randomUUID(),
          documentId,
          content,
          JSON.stringify(embedding),
        );
      }

      return res.status(201).json({
        message: "PDF uploaded and processed successfully",
        document: {
          id: documentId,
          filename: req.file.originalname,
          status: "completed",
        },
        totalCharacters: result.text.length,
      });
    } catch (error) {
      try {
        const cleanup = db.transaction(() => {
          db.prepare("DELETE FROM chunks WHERE document_id = ?").run(
            documentId,
          );

          db.prepare("DELETE FROM documents WHERE id = ? AND user_id = ?").run(
            documentId,
            req.userId,
          );
        });

        cleanup();
      } catch (cleanupError) {
        console.error("Database cleanup error:", cleanupError);
      }

      if (fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error("PDF upload error:", error);

      return res.status(500).json({
        message: "Failed to process PDF",
      });
    } finally {
      await parser?.destroy();
    }
  },
);

router.get("/", authenticateToken, (req, res) => {
  try {
    const documents = db
      .prepare(
        `
      SELECT id, filename, status, created_at
      FROM documents
      WHERE user_id = ?
      ORDER BY created_at DESC
    `,
      )
      .all(req.userId);

    return res.json({
      success: true,
      total: documents.length,
      documents,
    });
  } catch (error) {
    console.error("Document listing error:", error);

    return res.status(500).json({
      message: "Failed to retrieve documents",
    });
  }
});

router.delete("/:id", authenticateToken, (req, res) => {
  try {
    const document = db
      .prepare(
        `
      SELECT id, file_path
      FROM documents
      WHERE id = ? AND user_id = ?
    `,
      )
      .get(req.params.id, req.userId) as
      { id: string; file_path: string } | undefined;

    if (!document) {
      return res.status(404).json({
        message: "Document not found",
      });
    }

    // Delete associated chunks first.
    const deleteChunks = db.prepare(`
      DELETE FROM chunks
      WHERE document_id = ?
    `);

    // Delete the document record.
    const deleteDocument = db.prepare(`
      DELETE FROM documents
      WHERE id = ? AND user_id = ?
    `);

    const deleteTransaction = db.transaction(() => {
      deleteChunks.run(document.id);
      deleteDocument.run(document.id, req.userId);
    });

    deleteTransaction();

    // Delete the actual PDF file.
    if (fs.existsSync(document.file_path)) {
      fs.unlinkSync(document.file_path);
    }

    return res.json({
      success: true,
      message: "Document and associated data deleted successfully",
    });
  } catch (error) {
    console.error("Document deletion error:", error);

    return res.status(500).json({
      message: "Failed to delete document",
    });
  }
});

export default router;
