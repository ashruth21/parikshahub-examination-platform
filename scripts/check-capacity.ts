import dotenv from "dotenv";
dotenv.config({ path: ".env" });

import { PrismaClient } from "../apps/api-exam/generated/client/index.js";

const prisma = new PrismaClient();

async function main() {
  const centre = await prisma.centre.findFirst({
    where: { name: "ParikshaHub Demo Centre" },
    include: { allocations: true }
  });

  console.log({
    centre: centre?.name,
    capacity: centre?.capacity,
    allocatedSeats: centre?.allocations.length,
    seatNumbers: centre?.allocations.map(a => a.seatNumber).sort((a,b) => a-b)
  });
}

main().finally(() => prisma.$disconnect());
