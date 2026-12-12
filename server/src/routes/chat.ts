import { Router } from "express";
import { authenticateToken } from "../middleware/auth.js";
import { generateEmbedding, ai } from "../services/gemini.js";
import db from "../database.js";

const router = Router();

// 1. Calculate cosine similarity between two embeddings.
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return 0;
  }

  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    magnitudeA += a[i] * a[i];
    magnitudeB += b[i] * b[i];
  }

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB));
}

// 2. Define the structure of a retrieved document chunk.
interface RetrievedChunk {
  id: string;
  content: string;
  embedding: string;
  filename: string;
}

// 3. Retrieve the most relevant chunks from SQLite.
function retrieveRelevantChunks(
  userId: string,
  queryEmbedding: number[],
  limit: number = 5,
): (RetrievedChunk & { similarity: number })[] {
  const chunks = db
    .prepare(
      `
      SELECT
        chunks.id,
        chunks.content,
        chunks.embedding,
        documents.filename
      FROM chunks
      INNER JOIN documents
        ON chunks.document_id = documents.id
      WHERE documents.user_id = ?
        AND documents.status = 'completed'
        AND chunks.embedding IS NOT NULL
    `,
    )
    .all(userId) as RetrievedChunk[];

  const scoredChunks = chunks.map((chunk) => {
    const storedEmbedding: number[] = JSON.parse(chunk.embedding);

    return {
      ...chunk,
      similarity: cosineSimilarity(queryEmbedding, storedEmbedding),
    };
  });

  return scoredChunks
    .filter((chunk) => chunk.similarity >= 0.65)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

// 4. Chat API endpoint.
router.post("/", authenticateToken, async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Please provide a valid question",
      });
    }

    // Check whether the authenticated user ID exists.
    const userId = req.userId;

    if (!userId) {
      return res.status(401).json({
        message: "Unauthorized. Please log in again.",
      });
    }

    // Generate embedding for the user's question.
    const queryEmbedding = await generateEmbedding(question, "RETRIEVAL_QUERY");

    // Find the five most relevant document chunks.
    const relevantChunks = retrieveRelevantChunks(userId, queryEmbedding, 5);

    if (relevantChunks.length === 0) {
      return res.json({
        success: true,
        question,
        answer: "I couldn't find that information in the uploaded documents.",
        sources: [],
      });
    }

    // Combine the retrieved chunks into context for Gemini.
    const context = relevantChunks
      .map((chunk, index) => {
        return `Document ${index + 1}: ${chunk.filename}\n${chunk.content}`;
      })
      .join("\n\n");

    // Ask Gemini to answer using the retrieved document context.
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
      You are ViralLens, an assistant that answers questions based on uploaded documents.

      Rules:
      - Answer using only the information in the provided context.
      - Do not invent facts.
      - If the answer is not available in the context, say:
      "I couldn't find that information in the uploaded documents."

      Document context:
      ${context}

      User question:
      ${question}
      `,
    });

    const answer = response.text;

    if (relevantChunks.length === 0) {
      return res.status(404).json({
        message: "No uploaded documents found. Please upload a PDF first.",
      });
    }

    const cannotAnswer = answer?.includes(
      "I couldn't find that information in the uploaded documents.",
    );

    return res.json({
      success: true,
      question,
      answer,
      sources: cannotAnswer
        ? []
        : relevantChunks.map((chunk) => ({
            id: chunk.id,
            content: chunk.content,
            filename: chunk.filename,
            similarity: chunk.similarity,
          })),
    });
  } catch (error) {
    console.error("Chat retrieval error:", error);

    return res.status(500).json({
      message: "Failed to retrieve relevant information",
    });
  }
});

export default router;
