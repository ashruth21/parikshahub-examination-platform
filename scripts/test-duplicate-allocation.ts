import dotenv from "dotenv";
dotenv.config({ path: ".env" });

import {
  connectMessaging,
  publishEvent
} from "@pariksha/messaging";

async function main() {
  const { connection, channel } = await connectMessaging();

  try {
    await publishEvent(channel, "application.submitted", {
      eventId: crypto.randomUUID(),
      applicationId: "duplicate-allocation-test",
      candidateId: "6f80132e-2100-42d7-9d76-f90d1363b315",
      examCode: "PARIKSHA-2026",
      occurredAt: new Date().toISOString()
    });

    console.log("Duplicate candidate event published.");
  } finally {
    await channel.close();
    await connection.close();
  }
}

main().catch(console.error);
