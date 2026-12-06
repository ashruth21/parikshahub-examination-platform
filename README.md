\# ParikshaHub — Distributed Examination Platform



ParikshaHub is a distributed examination management platform prototype built for a large-scale recruitment examination scenario.



The project demonstrates a React candidate portal, independently running backend services, PostgreSQL databases, RabbitMQ event communication, and background workers.



\## Technology Stack



\- \*\*Frontend:\*\* React, TypeScript, Vite

\- \*\*Backend:\*\* Node.js, Express, TypeScript

\- \*\*Database:\*\* PostgreSQL

\- \*\*ORM:\*\* Prisma

\- \*\*Message Broker:\*\* RabbitMQ

\- \*\*Cache:\*\* Redis

\- \*\*Object Storage:\*\* SeaweedFS (S3-compatible)

\- \*\*Validation:\*\* Zod

\- \*\*Infrastructure:\*\* Docker Compose



\## Architecture



The application has three backend services:



| Service | Port | Responsibility |

|---|---:|---|

| Application API | 4001 | Candidates and applications |

| Examination API | 4002 | Centres, shifts and seat allocations |

| Results API | 4003 | Scoring, revisions and result publication |

| React Web App | 5173 | Candidate application interface |



Two background workers handle asynchronous tasks:



\- \*\*Allocation Worker:\*\* Consumes application events and assigns available examination seats.

\- \*\*Notification Worker:\*\* Consumes application events and logs notification tasks in demonstration mode.



Each backend service owns a separate PostgreSQL database.



\## Prerequisites



Install the following before running the project:



\- Node.js and npm

\- Docker Desktop

\- Git



Make sure Docker Desktop is running before starting the infrastructure.



\## Project Setup



\### 1. Clone the repository



```bash

git clone YOUR\_PUBLIC\_GITHUB\_REPOSITORY\_URL

cd parikshahub-examination-platform

```



Replace the repository URL with the actual public GitHub repository URL.



\### 2. Install dependencies



```bash

npm install

```



\### 3. Configure environment variables



Copy the example environment file:



\*\*Windows PowerShell:\*\*



```powershell

Copy-Item .env.example .env

```



Review `.env` and configure the local database and service credentials if necessary.



Do not commit `.env` or production secrets to GitHub.



\### 4. Start infrastructure



```bash

docker compose up -d

```



This starts:



| Infrastructure | Local address |

|---|---|

| PostgreSQL | localhost:5432 |

| Redis | localhost:6379 |

| RabbitMQ | localhost:5672 |

| RabbitMQ Management | http://localhost:15672 |

| SeaweedFS | http://localhost:8333 |



Wait until the infrastructure containers are healthy.



\### 5. Generate Prisma clients and apply migrations



Run these commands from the repository root:



```bash

npx prisma generate --schema=apps/api-application/prisma/schema.prisma

npx prisma generate --schema=apps/api-exam/prisma/schema.prisma

npx prisma generate --schema=apps/api-results/prisma/schema.prisma

```



Apply the database migrations:



```bash

npx prisma migrate deploy --schema=apps/api-application/prisma/schema.prisma

npx prisma migrate deploy --schema=apps/api-exam/prisma/schema.prisma

npx prisma migrate deploy --schema=apps/api-results/prisma/schema.prisma

```



\### 6. Seed examination data



```bash

npx tsx scripts/seed-exam.ts

```



The seed script creates demonstration examination centre and shift data.



The current demonstration centre has limited capacity. Add more centre and shift records before testing additional allocations after it becomes full.



\## Running the Application



Keep each process running in its own PowerShell terminal.



Run every command from the repository root.



\### Terminal 1 — Backend APIs



```bash

npm run dev

```



Starts the Application, Examination, and Results APIs.



\### Terminal 2 — Allocation Worker



```bash

npm run dev --workspace=apps/worker-allocation

```



\### Terminal 3 — Notification Worker



```bash

npm run dev --workspace=apps/worker-notifications

```



\### Terminal 4 — React Frontend



```bash

npm run dev --workspace=apps/web

```



Open the frontend:



http://localhost:5173



\## API Endpoints



\### Application Service — Port 4001



| Method | Endpoint | Purpose |

|---|---|---|

| GET | `/` | Service information |

| GET | `/health` | Health check |

| POST | `/api/applications` | Submit an application |



\### Examination Service — Port 4002



| Method | Endpoint | Purpose |

|---|---|---|

| GET | `/` | Service information |

| GET | `/health` | Health check |

| GET | `/api/allocations/:candidateId` | Retrieve candidate allocation |



\### Results Service — Port 4003



| Method | Endpoint | Purpose |

|---|---|---|

| GET | `/` | Service information |

| GET | `/health` | Health check |

| POST | `/api/results/score` | Calculate a draft score |

| POST | `/api/results/:candidateId/publish` | Publish a draft result |

| GET | `/api/results/:candidateId` | Retrieve a published result |



The scoring endpoint accepts question-level answer data. Its current rules are:



\- Correct answer: +1

\- Incorrect answer: -0.25

\- Unanswered: 0

\- Dropped question: +1



For multiple-correct-answer questions, the selected answer set must match the configured correct answer set.



\## Build and Test



Build the workspaces:



```bash

npm run build

```



Run the configured test command:



```bash

npm test

```



The test command uses Vitest. Additional automated scenario and invariant tests are still required for full assessment coverage.



\## Current Implementation Status



\### Implemented



\- React candidate application interface.

\- Three independent Express APIs.

\- Separate PostgreSQL databases.

\- Prisma schemas and migrations.

\- RabbitMQ event exchange.

\- Application submission event.

\- Background allocation worker.

\- Notification worker in demonstration mode.

\- Basic capacity-aware seat allocation.

\- Question-level raw scoring.

\- Draft and published result states.

\- Basic result revision records.

\- Docker Compose infrastructure.



\### Known Limitations



This is a development prototype, not a production-ready examination platform.



\- Payment gateway integration and refund processing are not implemented.

\- Actual score normalization is not implemented; normalized score currently uses the raw score.

\- QR-based admit card generation is not implemented.

\- Scan upload, image processing, and answer-sheet review workflows are not implemented.

\- Objection management and merit-list generation are not implemented.

\- Authentication and role-based authorization need to be added.

\- Notification delivery is currently demonstration-only.

\- Full retry, reconciliation, and transactional outbox mechanisms remain future work.

\- Large-scale performance and concurrency testing remain outstanding.



See \[docs/solution.md](docs/solution.md) for the architecture, design decisions, reliability considerations, and implementation status.



\## Repository Structure



```text

parikshahub-examination-platform/

├── apps/

│   ├── api-application/

│   ├── api-exam/

│   ├── api-results/

│   ├── web/

│   ├── worker-allocation/

│   └── worker-notifications/

├── infrastructure/

│   └── postgres/

├── packages/

│   └── messaging/

├── scripts/

│   ├── check-allocation.ts

│   ├── check-capacity.ts

│   ├── seed-exam.ts

│   └── test-duplicate-allocation.ts

├── docs/

│   └── solution.md

├── tests/

├── load-test/

├── docker-compose.yml

├── package.json

└── README.md

```



\## Design Documentation



\- \[Technical Solution](docs/solution.md)

\- API specification: `docs/openapi.yaml` (planned)

\- Event catalogue: `docs/events.md` (planned)

\- Operations guide: `docs/operations.md` (planned)



\## Future Improvements



1\. Implement payment idempotency and refund processing.

2\. Add accessibility-aware deterministic allocation.

3\. Implement QR admit cards and resumable generation.

4\. Build an answer-sheet ingestion and review pipeline.

5\. Implement versioned answer keys and normalization.

6\. Add objection processing and merit-list generation.

7\. Add secure authentication, authorization, and audit trails.

8\. Add automated scenario tests and load testing.



\## License



This repository is provided for software engineering assessment and demonstration purposes.

