import dotenv from "dotenv";
dotenv.config({ path: ".env" });

import { PrismaClient } from "../apps/api-exam/generated/client/index.js";

const prisma = new PrismaClient();

async function main() {
  const centreName = "ParikshaHub Backup Centre";

  let centre = await prisma.centre.findFirst({
    where: { name: centreName }
  });

  if (!centre) {
    centre = await prisma.centre.create({
      data: {
        name: centreName,
        address: "Hyderabad, Telangana",
        capacity: 20
      }
    });
    console.log("Created backup centre.");
  } else {
    console.log("Backup centre already exists; preserving it.");
  }

  const shift = await prisma.shift.findFirst({
    where: { examCode: "PARIKSHA-2026", shiftNumber: 1 }
  });

  if (!shift) {
    throw new Error("PARIKSHA-2026 shift 1 was not found.");
  }

  const centres = await prisma.centre.findMany({
    include: { allocations: true },
    orderBy: { name: "asc" }
  });

  console.log("\nCentre capacity report:");
  for (const item of centres) {
    const allocated = item.allocations.filter(
      (allocation) => allocation.shiftId === shift.id
    ).length;

    console.log({
      centre: item.name,
      capacity: item.capacity,
      allocatedForShift: allocated,
      availableForShift: Math.max(0, item.capacity - allocated)
    });
  }
}

main()
  .catch((error) => {
    console.error("Centre setup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
