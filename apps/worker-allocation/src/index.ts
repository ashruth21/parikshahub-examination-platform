import dotenv from "dotenv";
dotenv.config({ path: "../../.env" });

import {
  connectMessaging,
  EVENT_EXCHANGE,
  DEAD_LETTER_EXCHANGE,
  publishEvent
} from "@pariksha/messaging";

import { PrismaClient } from "../../api-exam/generated/client/index.js";
import { findAvailableSeat } from "./seat-selection.js";

const prisma = new PrismaClient();

const QUEUE = "application.allocation";
const DEAD_QUEUE = "application.allocation.dlq";

async function allocateSeat(candidateId: string, examCode: string) {
  return prisma.$transaction(async (tx) => {
    // Lock all centres so concurrent allocation transactions
    // using this algorithm cannot exceed centre capacity.
    await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "Centre" ORDER BY "id" FOR UPDATE
    `;

    // Make repeated processing of the same candidate idempotent.
    const existing = await tx.allocation.findUnique({
      where: { candidateId },
      include: { centre: true, shift: true }
    });

    if (existing) {
      return { allocation: existing, alreadyAllocated: true };
    }

    const centres = await tx.centre.findMany({
      orderBy: [{ name: "asc" }, { id: "asc" }]
    });

    const shifts = await tx.shift.findMany({
      where: { examCode },
      orderBy: [
        { date: "asc" },
        { shiftNumber: "asc" },
        { id: "asc" }
      ]
    });

    if (centres.length === 0 || shifts.length === 0) {
      throw new Error("No centres or shifts configured for this exam");
    }

    // Deterministic selection: earliest shift, then alphabetically
    // ordered centre, with the smallest available seat number.
    for (const shift of shifts) {
      for (const centre of centres) {
        const allocatedSeats = await tx.allocation.findMany({
          where: {
            centreId: centre.id,
            shiftId: shift.id
          },
          select: { seatNumber: true },
          orderBy: { seatNumber: "asc" }
        });

        const seatNumber = findAvailableSeat(
          centre.capacity,
          allocatedSeats.map((seat) => seat.seatNumber)
        );

        if (seatNumber === null) {
          continue;
        }

        const allocation = await tx.allocation.create({
          data: {
            candidateId,
            centreId: centre.id,
            shiftId: shift.id,
            seatNumber
          },
          include: {
            centre: true,
            shift: true
          }
        });

        return { allocation, alreadyAllocated: false };
      }
    }

    throw new Error("NO_CAPACITY_AVAILABLE");
  });
}

async function startWorker() {
  const { connection, channel } = await connectMessaging();

  await channel.assertQueue(DEAD_QUEUE, { durable: true });

  await channel.bindQueue(
    DEAD_QUEUE,
    DEAD_LETTER_EXCHANGE,
    DEAD_QUEUE
  );

  await channel.assertQueue(QUEUE, {
    durable: true,
    arguments: {
      "x-dead-letter-exchange": DEAD_LETTER_EXCHANGE,
      "x-dead-letter-routing-key": DEAD_QUEUE
    }
  });

  await channel.bindQueue(
    QUEUE,
    EVENT_EXCHANGE,
    "application.submitted"
  );

  await channel.prefetch(1);

  console.log("Allocation worker ready");

  channel.consume(QUEUE, async (message) => {
    if (!message) return;

    try {
      const event = JSON.parse(message.content.toString());

      if (
        typeof event.eventId !== "string" ||
        typeof event.candidateId !== "string" ||
        typeof event.examCode !== "string"
      ) {
        throw new Error("Invalid application event");
      }

      console.log("Allocating candidate:", event.candidateId);

      const result = await allocateSeat(
        event.candidateId,
        event.examCode
      );

      const allocation = result.allocation;

      if (!result.alreadyAllocated) {
        await publishEvent(channel, "allocation.completed", {
          eventId: crypto.randomUUID(),
          candidateId: allocation.candidateId,
          allocationId: allocation.id,
          centreId: allocation.centreId,
          centreName: allocation.centre.name,
          shiftId: allocation.shiftId,
          shiftNumber: allocation.shift.shiftNumber,
          seatNumber: allocation.seatNumber,
          examCode: event.examCode,
          occurredAt: new Date().toISOString()
        });
      }

      console.log(
        result.alreadyAllocated
          ? "Candidate already has an allocation:"
          : "Seat allocated successfully:",
        {
          candidateId: allocation.candidateId,
          centre: allocation.centre.name,
          shift: allocation.shift.shiftNumber,
          seat: allocation.seatNumber
        }
      );

      channel.ack(message);
    } catch (error) {
      console.error("Allocation failed:", error);
      channel.nack(message, false, false);
    }
  });

  const shutdown = async () => {
    console.log("Stopping allocation worker...");
    await channel.close();
    await connection.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startWorker().catch(async (error) => {
  console.error("Allocation worker startup failed:", error);
  await prisma.$disconnect();
  process.exit(1);
});

