import dotenv from "dotenv";
dotenv.config({ path: ".env" });

import { PrismaClient } from "../apps/api-exam/generated/client/index.js";

const prisma = new PrismaClient();

async function main() {
  const allocation = await prisma.allocation.findUnique({
    where: {
      candidateId: "6f80132e-2100-42d7-9d76-f90d1363b315"
    },
    include: {
      centre: true,
      shift: true
    }
  });

  if (!allocation) {
    console.log("No allocation found in database.");
    return;
  }

  console.log("Allocation verified in PostgreSQL:");
  console.log({
    candidateId: allocation.candidateId,
    centre: allocation.centre.name,
    seatNumber: allocation.seatNumber,
    shiftNumber: allocation.shift.shiftNumber,
    examCode: allocation.shift.examCode
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
