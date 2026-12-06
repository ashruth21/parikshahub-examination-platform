
import dotenv from "dotenv";
dotenv.config({ path: "../../.env" });

import express from "express";
import cors from "cors";
import helmet from "helmet";
import { z } from "zod";
import { calculateScore } from "./scoring.js";
import { PrismaClient } from "../generated/client/index.js";

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.RESULTS_PORT || 4003);

app.use(helmet());
app.use(cors());
app.use(express.json());

const answerSchema = z.object({
  questionId: z.string().min(1),
  correctAnswers: z.array(z.string()),
  selectedAnswers: z.array(z.string()),
  dropped: z.boolean().optional().default(false)
});

const scoringSchema = z.object({
  candidateId: z.string().uuid(),
  examCode: z.string().min(2).max(30),
  questions: z.array(answerSchema).min(1)
});

app.get("/", (_req, res) => {
  res.json({
    service: "ParikshaHub Results API",
    status: "running"
  });
});

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "healthy",
      service: "results-api",
      database: "connected"
    });
  } catch (error) {
    console.error("Results database health check failed:", error);

    res.status(503).json({
      status: "unhealthy",
      service: "results-api",
      database: "disconnected"
    });
  }
});

// Submit or recalculate a candidate's draft result.
app.post("/api/results/score", async (req, res) => {
  try {
    const validation = scoringSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        error: "Invalid scoring request",
        details: validation.error.issues
      });
    }

    const { candidateId, examCode, questions } = validation.data;

    const questionIds = questions.map((question) => question.questionId);

    if (new Set(questionIds).size !== questionIds.length) {
      return res.status(400).json({
        error: "Duplicate question IDs are not allowed"
      });
    }

    const calculated = calculateScore(questions);

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.examResult.findUnique({
        where: { candidateId }
      });

      if (!existing) {
        return tx.examResult.create({
          data: {
            candidateId,
            examCode,
            rawScore: calculated.score,
            normalizedScore: calculated.score,
            status: "DRAFT",
            revision: 1
          }
        });
      }

      if (existing.status === "PUBLISHED") {
        throw new Error(
          "Published results cannot be overwritten. Use a revision workflow."
        );
      }

      const nextRevision = existing.revision + 1;

      const updated = await tx.examResult.update({
        where: { candidateId },
        data: {
          examCode,
          rawScore: calculated.score,
          normalizedScore: calculated.score,
          revision: nextRevision
        }
      });

      await tx.resultRevision.create({
        data: {
          candidateId,
          revision: nextRevision,
          reason: "Recalculated examination score",
          oldScore: existing.rawScore,
          newScore: calculated.score
        }
      });

      return updated;
    });

    return res.status(200).json({
      message: "Score calculated and saved as a draft",
      result: {
        candidateId: result.candidateId,
        examCode: result.examCode,
        rawScore: Number(result.rawScore),
        normalizedScore: Number(result.normalizedScore),
        status: result.status,
        revision: result.revision
      },
      breakdown: calculated
    });
  } catch (error) {
    console.error("Score calculation failed:", error);

    if (
      error instanceof Error &&
      error.message.includes("Published results")
    ) {
      return res.status(409).json({
        error: error.message
      });
    }

    return res.status(500).json({
      error: "Unable to calculate examination score"
    });
  }
});

// Publish a draft result explicitly.
app.post("/api/results/:candidateId/publish", async (req, res) => {
  try {
    const candidateId = req.params.candidateId;

    if (!z.string().uuid().safeParse(candidateId).success) {
      return res.status(400).json({
        error: "Invalid candidate ID"
      });
    }

    const result = await prisma.examResult.findUnique({
      where: { candidateId }
    });

    if (!result) {
      return res.status(404).json({
        error: "Result not found"
      });
    }

    if (result.status === "PUBLISHED") {
      return res.status(409).json({
        error: "Result has already been published",
        revision: result.revision
      });
    }

    const published = await prisma.examResult.update({
      where: { candidateId },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date()
      }
    });

    return res.json({
      message: "Result published successfully",
      result: {
        candidateId: published.candidateId,
        examCode: published.examCode,
        normalizedScore: Number(published.normalizedScore),
        status: published.status,
        revision: published.revision,
        publishedAt: published.publishedAt
      }
    });
  } catch (error) {
    console.error("Result publication failed:", error);

    return res.status(500).json({
      error: "Unable to publish result"
    });
  }
});

// Candidates can retrieve only published results.
app.get("/api/results/:candidateId", async (req, res) => {
  try {
    const candidateId = req.params.candidateId;

    if (!z.string().uuid().safeParse(candidateId).success) {
      return res.status(400).json({
        error: "Invalid candidate ID"
      });
    }

    const result = await prisma.examResult.findUnique({
      where: { candidateId }
    });

    if (!result || result.status !== "PUBLISHED") {
      return res.status(404).json({
        error: "Published result not found"
      });
    }

    return res.json({
      candidateId: result.candidateId,
      examCode: result.examCode,
      score: Number(result.normalizedScore),
      status: result.status,
      revision: result.revision,
      publishedAt: result.publishedAt
    });
  } catch (error) {
    console.error("Result retrieval failed:", error);

    return res.status(500).json({
      error: "Unable to retrieve result"
    });
  }
});

async function start() {
  try {
    await prisma.$connect();

    app.listen(PORT, () => {
      console.log(`Results API running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start Results API:", error);
    process.exit(1);
  }
}

async function shutdown() {
  console.log("Shutting down Results API...");
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

start();

