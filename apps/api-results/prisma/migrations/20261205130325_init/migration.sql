-- CreateTable
CREATE TABLE "ExamResult" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "examCode" TEXT NOT NULL,
    "rawScore" DECIMAL(10,2) NOT NULL,
    "normalizedScore" DECIMAL(10,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResultRevision" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "oldScore" DECIMAL(10,2),
    "newScore" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResultRevision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ExamResult_candidateId_key" ON "ExamResult"("candidateId");

-- CreateIndex
CREATE UNIQUE INDEX "ResultRevision_candidateId_revision_key" ON "ResultRevision"("candidateId", "revision");
