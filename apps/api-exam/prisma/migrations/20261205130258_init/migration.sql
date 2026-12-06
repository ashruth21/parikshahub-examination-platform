-- CreateTable
CREATE TABLE "Centre" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,

    CONSTRAINT "Centre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shift" (
    "id" TEXT NOT NULL,
    "examCode" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "shiftNumber" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,

    CONSTRAINT "Shift_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Allocation" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "shiftId" TEXT NOT NULL,
    "seatNumber" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Allocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Shift_examCode_date_shiftNumber_key" ON "Shift"("examCode", "date", "shiftNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Allocation_candidateId_key" ON "Allocation"("candidateId");

-- CreateIndex
CREATE UNIQUE INDEX "Allocation_centreId_shiftId_seatNumber_key" ON "Allocation"("centreId", "shiftId", "seatNumber");

-- AddForeignKey
ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Centre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Allocation" ADD CONSTRAINT "Allocation_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "Shift"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
