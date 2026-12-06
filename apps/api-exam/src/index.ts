
import dotenv from "dotenv";
dotenv.config({ path: "../../.env" });

import express from "express";
import cors from "cors";
import helmet from "helmet";
import { PrismaClient } from "../generated/client/index.js";

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.EXAM_PORT || 4002);

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    service: "ParikshaHub Exam API",
    status: "running"
  });
});

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "healthy",
      service: "exam-api",
      database: "connected"
    });
  } catch (error) {
    console.error("Exam database health check failed:", error);

    res.status(503).json({
      status: "unhealthy",
      service: "exam-api",
      database: "disconnected"
    });
  }
});

// Get a candidate's examination allocation.
app.get("/api/allocations/:candidateId", async (req, res) => {
  try {
    const candidateId = req.params.candidateId;

    if (
      typeof candidateId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(candidateId)
    ) {
      return res.status(400).json({
        error: "Invalid candidate ID"
      });
    }

    const allocation = await prisma.allocation.findUnique({
      where: { candidateId },
      include: {
        centre: true,
        shift: true
      }
    });

    if (!allocation) {
      return res.status(404).json({
        error: "No examination allocation found for this candidate"
      });
    }

    return res.json({
      message: "Allocation retrieved successfully",
      allocation: {
        allocationId: allocation.id,
        candidateId: allocation.candidateId,
        centre: {
          id: allocation.centre.id,
          name: allocation.centre.name,
          address: allocation.centre.address
        },
        exam: {
          code: allocation.shift.examCode,
          date: allocation.shift.date,
          shiftNumber: allocation.shift.shiftNumber,
          startTime: allocation.shift.startTime,
          endTime: allocation.shift.endTime
        },
        seatNumber: allocation.seatNumber,
        allocatedAt: allocation.createdAt
      }
    });
  } catch (error) {
    console.error("Allocation lookup failed:", error);

    return res.status(500).json({
      error: "Unable to retrieve examination allocation"
    });
  }
});

async function start() {
  try {
    await prisma.$connect();

    app.listen(PORT, () => {
      console.log(`Exam API running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start Exam API:", error);
    process.exit(1);
  }
}

async function shutdown() {
  console.log("Shutting down Exam API...");
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

start();
