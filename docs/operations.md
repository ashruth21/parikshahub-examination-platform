\# ParikshaHub — Operations Guide



\## 1. Prerequisites



\- Node.js and npm

\- Docker Desktop with Docker Compose

\- Git

\- Windows PowerShell or a compatible terminal



\## 2. Environment configuration



Copy `.env.example` to `.env` and configure local development credentials.



Never commit `.env` or production secrets.



\## 3. Start infrastructure



From the project root:



```powershell

docker compose up -d

docker compose ps

```



Infrastructure includes PostgreSQL, Redis, RabbitMQ and SeaweedFS.



Check infrastructure logs:



```powershell

docker compose logs --tail=100

```



\## 4. Database setup



After infrastructure is healthy:



```powershell

npx prisma migrate deploy --schema apps/api-application/prisma/schema.prisma

npx prisma migrate deploy --schema apps/api-exam/prisma/schema.prisma

npx prisma migrate deploy --schema apps/api-results/prisma/schema.prisma

```



Seed examination centre and shift data:



```powershell

npx tsx scripts/seed-exam.ts

```



Do not repeatedly seed production data.



\## 5. Start application services



Open separate PowerShell terminals in the project root.



Terminal 1 — Application API:



```powershell

npm run dev --workspace=apps/api-application

```



Terminal 2 — Exam API:



```powershell

npm run dev --workspace=apps/api-exam

```



Terminal 3 — Results API:



```powershell

npm run dev --workspace=apps/api-results

```



Terminal 4 — Allocation worker:



```powershell

npm run dev --workspace=apps/worker-allocation

```



Terminal 5 — Notification worker:



```powershell

npm run dev --workspace=apps/worker-notifications

```



Terminal 6 — Web application:



```powershell

npm run dev --workspace=apps/web

```



\## 6. Health checks



\- Application API: `http://localhost:4001/health`

\- Exam API: `http://localhost:4002/health`

\- Results API: `http://localhost:4003/health`

\- Candidate frontend: `http://localhost:5173`



Each API health endpoint checks its database connection.



\## 7. Automated tests and scenario runner



Run unit tests:



```powershell

npm test

```



Build all workspaces:



```powershell

npm run build

```



Run the implemented-scope end-to-end scenario:



```powershell

npm run scenario

```



The scenario runner checks API health, candidate application submission, asynchronous seat allocation, score calculation, result publication and duplicate publication rejection.



The runner requires infrastructure, APIs and both workers to be running.



\## 8. RabbitMQ monitoring



Open `http://localhost:15672` and inspect:



\- `application.allocation`

\- `notifications.email`

\- `application.allocation.dlq`

\- `notifications.email.dlq`



Inspect dead-letter queues before attempting message recovery. The current workers reject failed messages without automatic retry, so investigate the error and message payload before replaying anything.



\## 9. Storage and database monitoring



PostgreSQL runs on port `5432`.



Redis runs on port `6379`.



SeaweedFS S3 API runs on port `8333` in the current Compose configuration.



Inspect container health and logs:



```powershell

docker compose ps

docker compose logs --tail=100 postgres redis rabbitmq seaweedfs

```



\## 10. Shutdown



Stop the Node.js services and workers using Ctrl+C in their respective terminals.



Stop infrastructure containers:



```powershell

docker compose down

```



Persistent volumes are retained. To remove all local database and infrastructure data, `docker compose down -v` can be used, but this is destructive and should not be used casually.



\## 11. Current prototype limitations



This repository is a local assessment prototype, not a production-ready examination platform.



\- Payment gateway integration and payment reconciliation are not implemented.

\- Candidate authentication and administrator authorization are not implemented.

\- QR-based admit cards and PDF generation are not implemented.

\- Answer-sheet image ingestion, OCR and manual review workflows are not implemented.

\- Normalization and merit-list generation are not implemented.

\- Objection handling and refunds are not implemented.

\- Notification worker logs demo tasks; it does not send real email or SMS.

\- Object storage is provisioned but not integrated into sheet processing.

\- Event publishing does not yet use a transactional outbox or publisher confirms.

\- Allocation uses a database transaction and centre row locks, but large-scale concurrency and throughput require further load testing.

\- Result publication currently has no role-based authorization or scheduled publication barrier.



Do not expose the local prototype or its demo credentials as a secure public production service.



