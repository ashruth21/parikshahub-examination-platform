import dotenv from "dotenv";
dotenv.config({ path: ".env" });

import { PrismaClient } from "../apps/api-exam/generated/client/index.js";

const prisma = new PrismaClient();

async function seed() {
  const centreName = "ParikshaHub Demo Centre";

  let centre = await prisma.centre.findFirst({
    where: { name: centreName }
  });

  if (!centre) {
    centre = await prisma.centre.create({
      data: {
        name: centreName,
        address: "Hyderabad, Telangana",
        capacity: 5
      }
    });
  }

  const date = new Date("2026-12-06T00:00:00.000Z");

  const shift = await prisma.shift.upsert({
    where: {
      examCode_date_shiftNumber: {
        examCode: "PARIKSHA-2026",
        date,
        shiftNumber: 1
      }
    },
    update: {},
    create: {
      examCode: "PARIKSHA-2026",
      date,
      shiftNumber: 1,
      startTime: "09:00",
      endTime: "12:00"
    }
  });

  console.log("Demo examination data ready:");
  console.log({
    centre: centre.name,
    capacity: centre.capacity,
    shift: shift.shiftNumber,
    examCode: shift.examCode,
    date: shift.date.toISOString()
  });
}

seed()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
