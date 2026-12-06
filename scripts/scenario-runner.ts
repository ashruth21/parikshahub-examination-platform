import { randomUUID } from "node:crypto";

const APPLICATION_API = "http://localhost:4001";
const EXAM_API = "http://localhost:4002";
const RESULTS_API = "http://localhost:4003";

async function request(url: string, options?: RequestInit) {
  const response = await fetch(url, options);
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

async function waitForAllocation(candidateId: string) {
  for (let attempt = 1; attempt <= 30; attempt++) {
    const result = await request(
      `${EXAM_API}/api/allocations/${candidateId}`
    );

    if (result.status === 200) return result.body;

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  throw new Error("Allocation was not completed within 30 seconds");
}

async function run() {
  console.log("\n=== ParikshaHub implemented-scope scenario ===\n");

  const healthChecks = [
    ["Application API", `${APPLICATION_API}/health`],
    ["Exam API", `${EXAM_API}/health`],
    ["Results API", `${RESULTS_API}/health`]
  ] as const;

  for (const [name, url] of healthChecks) {
    const result = await request(url);
    if (result.status !== 200) {
      throw new Error(`${name} health check failed: HTTP ${result.status}`);
    }
    console.log(`[PASS] ${name} is healthy`);
  }

  const unique = randomUUID().slice(0, 8);
  const application = await request(`${APPLICATION_API}/api/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: `Scenario Candidate ${unique}`,
      email: `scenario-${unique}@example.com`,
      phone: "9876543210",
      examCode: "PARIKSHA-2026"
    })
  });

  if (application.status !== 201) {
    throw new Error(`Application submission failed: ${JSON.stringify(application.body)}`);
  }

  const candidateId = application.body.application?.candidateId;

  if (!candidateId) {
    throw new Error("Application response did not contain candidateId");
  }

  console.log("[PASS] Candidate application submitted");
  console.log(`Candidate ID: ${candidateId}`);

  const allocationResponse = await waitForAllocation(candidateId);
  const allocation = allocationResponse.allocation ?? allocationResponse;
  console.log("[PASS] Allocation worker assigned a seat");
  console.log(
    `Centre: ${allocation.centre.name}; Seat: ${allocation.seatNumber}; Shift: ${allocation.exam.shiftNumber}`
  );

  const scoring = await request(`${RESULTS_API}/api/results/score`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      candidateId,
      examCode: "PARIKSHA-2026",
      questions: [
        { questionId: "Q1", correctAnswers: ["A"], selectedAnswers: ["A"] },
        { questionId: "Q2", correctAnswers: ["B"], selectedAnswers: ["C"] },
        { questionId: "Q3", correctAnswers: ["C"], selectedAnswers: [] },
        { questionId: "Q4", correctAnswers: ["D"], selectedAnswers: [], dropped: true }
      ]
    })
  });

  if (scoring.status !== 200) {
    throw new Error(`Scoring failed: ${JSON.stringify(scoring.body)}`);
  }

  if (scoring.body.breakdown?.score !== 1.75) {
    throw new Error(`Unexpected score: ${JSON.stringify(scoring.body.breakdown)}`);
  }

  console.log("[PASS] Score calculated: 1.75");

  const publication = await request(
    `${RESULTS_API}/api/results/${candidateId}/publish`,
    { method: "POST" }
  );

  if (publication.status !== 200) {
    throw new Error(`Publication failed: ${JSON.stringify(publication.body)}`);
  }

  console.log("[PASS] Result published");

  const retrieved = await request(`${RESULTS_API}/api/results/${candidateId}`);

  if (retrieved.status !== 200 || retrieved.body.status !== "PUBLISHED") {
    throw new Error("Published result could not be retrieved");
  }

  console.log("[PASS] Published result is retrievable");

  const duplicatePublication = await request(
    `${RESULTS_API}/api/results/${candidateId}/publish`,
    { method: "POST" }
  );

  if (duplicatePublication.status !== 409) {
    throw new Error(
      `Expected duplicate publication HTTP 409, received ${duplicatePublication.status}`
    );
  }

  console.log("[PASS] Duplicate publication rejected with HTTP 409");

  console.log("\n=== All implemented-scope scenarios passed ===");
}

run().catch((error) => {
  console.error("\n[FAIL]", error);
  process.exitCode = 1;
});
