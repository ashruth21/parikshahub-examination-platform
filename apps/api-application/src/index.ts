import dotenv from "dotenv";
dotenv.config({ path: "../../.env" });

import express from "express";
import cors from "cors";
import helmet from "helmet";
import { z } from "zod";
import { PrismaClient } from "../generated/client/index.js";
import {
  connectMessaging,
  publishEvent
} from "@pariksha/messaging";

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.APPLICATION_PORT ?? 4001);

app.use(helmet());
app.use(cors());
app.use(express.json());

let messaging: Awaited<ReturnType<typeof connectMessaging>> | null = null;

const applicationSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().min(10).max(15),
  examCode: z.string().trim().min(2).max(30)
});

app.get("/", (_req, res) => {
  res.json({
    service: "ParikshaHub Application API",
    status: "running"
  });
});

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      service: "application-api",
      status: "healthy",
      database: "connected",
      rabbitmq: messaging ? "connected" : "disconnected"
    });
  } catch {
    res.status(503).json({
      service: "application-api",
      status: "unhealthy"
    });
  }
});

app.post("/api/applications", async (req, res) => {
  try {
    const validation = applicationSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        error: "Invalid application details",
        details: validation.error.issues
      });
    }

    if (!messaging) {
      return res.status(503).json({
        error: "Messaging service is unavailable"
      });
    }

    const { fullName, email, phone, examCode } = validation.data;

    const candidate = await prisma.candidate.upsert({
      where: { email },
      update: { fullName, phone },
      create: { fullName, email, phone }
    });

    const application = await prisma.application.create({
      data: {
        candidateId: candidate.id,
        examCode
      }
    });

    await publishEvent(
      messaging.channel,
      "application.submitted",
      {
        eventId: crypto.randomUUID(),
        applicationId: application.id,
        candidateId: candidate.id,
        examCode: application.examCode,
        occurredAt: new Date().toISOString()
      }
    );

    return res.status(201).json({
      message: "Application submitted successfully",
      application: {
        id: application.id,
        candidateId: candidate.id,
        examCode: application.examCode,
        status: application.status,
        feeAmount: application.feeAmount,
        feeWaived: application.feeWaived
      },
      eventPublished: true
    });
  } catch (error) {
    console.error("Application submission failed:", error);

    return res.status(500).json({
      error: "Unable to submit application"
    });
  }
});

async function startServer() {
  try {
    await prisma.$connect();
    messaging = await connectMessaging();

    app.listen(PORT, () => {
      console.log(`Application API running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Application API startup failed:", error);
    process.exit(1);
  }
}

async function shutdown() {
  console.log("Shutting down application API...");

  if (messaging) {
    await messaging.channel.close();
    await messaging.connection.close();
  }

  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();
