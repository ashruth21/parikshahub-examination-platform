import dotenv from "dotenv";
dotenv.config({ path: "../../.env" });

import {
  connectMessaging,
  EVENT_EXCHANGE,
  DEAD_LETTER_EXCHANGE
} from "@pariksha/messaging";

const QUEUE = "notifications.email";
const DEAD_QUEUE = "notifications.email.dlq";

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

  console.log("Notification worker listening for application.submitted");

  channel.consume(QUEUE, async (message) => {
    if (!message) return;

    try {
      const event = JSON.parse(message.content.toString());

      if (
        typeof event.eventId !== "string" ||
        typeof event.applicationId !== "string" ||
        typeof event.candidateId !== "string" ||
        typeof event.examCode !== "string"
      ) {
        throw new Error("Invalid application event");
      }

      console.log("Processing application notification:", {
        eventId: event.eventId,
        applicationId: event.applicationId,
        candidateId: event.candidateId,
        examCode: event.examCode
      });

      // Email/SMS provider integration will be added later.
      console.log("Notification task processed (demo mode)");

      channel.ack(message);
    } catch (error) {
      console.error("Notification worker failed:", error);
      channel.nack(message, false, false);
    }
  });

  const shutdown = async () => {
    console.log("Stopping notification worker...");
    await channel.close();
    await connection.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startWorker().catch((error) => {
  console.error("Notification worker startup failed:", error);
  process.exit(1);
});
