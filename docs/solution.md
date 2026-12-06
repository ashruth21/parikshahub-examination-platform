\# ParikshaHub — Technical Solution



\## 1. Project Overview



ParikshaHub is a distributed examination management platform designed for a large state recruitment examination.



The proposed examination scenario includes approximately 900,000 applicants, 450 examination centres, and three shifts across two days.



The platform is designed around independently deployable services, asynchronous event communication, background workers, and persistent data storage.



The current repository implements a local development foundation using React, Node.js, PostgreSQL, Redis, RabbitMQ, and S3-compatible object storage.



\## 2. Technology Stack



| Layer | Technology |

|---|---|

| Frontend | React, TypeScript, Vite |

| Backend | Node.js, Express, TypeScript |

| Database | PostgreSQL |

| ORM | Prisma |

| Cache / coordination | Redis |

| Message broker | RabbitMQ |

| Object storage | SeaweedFS (S3-compatible) |

| Validation | Zod |

| Testing | Vitest |

| Development | Docker Compose |



\## 3. High-Level Architecture



The platform is organized into three backend services and independent background workers.



\### Application Service



Responsible for:

\- Candidate records.

\- Examination applications.

\- Application submission.

\- Publishing application submission events.



Database: `pariksha\_application`



API port: `4001`



\### Examination Service



Responsible for:

\- Examination centres.

\- Examination shifts.

\- Candidate allocations.

\- Centre capacity checks.

\- Candidate seat assignments.



Database: `pariksha\_exam`



API port: `4002`



\### Results Service



Responsible for:

\- Recording candidate examination scores.

\- Applying question-level scoring rules.

\- Maintaining result revisions.

\- Publishing approved results.

\- Returning published results.



Database: `pariksha\_results`



API port: `4003`



\### Background Workers



The allocation worker consumes application events and attempts to allocate a candidate to an available examination seat.



The notification worker consumes application events and currently logs notification tasks in demonstration mode.



\## 4. Event-Driven Communication



RabbitMQ is used to exchange events between independently running components.



The current application submission flow is:



1\. The candidate submits an application.

2\. The Application Service validates the request.

3\. The application is stored in PostgreSQL.

4\. The service publishes an `application.submitted` event.

5\. The allocation worker consumes the event.

6\. The worker checks whether an allocation already exists.

7\. The worker checks available centre and shift capacity.

8\. If capacity is available, it creates an allocation.

9\. The notification worker consumes the application event and records a demonstration notification task.



The messaging exchange is named `pariksha.events`.



Dead-letter queues are configured for failed allocation and notification messages.



\## 5. Database Ownership



Each backend service owns its own PostgreSQL database.



\- Application Service: candidate and application data.

\- Examination Service: centres, shifts, and allocations.

\- Results Service: examination results and revision history.



Services should access their own database directly. Cross-service communication should use APIs or versioned events rather than directly accessing another service's database.



\## 6. Allocation Strategy



The allocation worker currently uses a database transaction and locks centre rows while selecting an available seat.



The worker:

\- Checks for an existing allocation for the candidate.

\- Loads centres and shifts in a deterministic order.

\- Checks the configured centre capacity.

\- Selects an available seat.

\- Creates the allocation within a transaction.

\- Publishes an allocation completion event.



A unique candidate allocation constraint prevents a candidate from receiving multiple allocation records.



A unique centre, shift, and seat constraint prevents duplicate seat assignments.



The current implementation is a local demonstration and has not been load-tested for 900,000 applicants or 450 centres.



Accessibility-aware allocation, fairness rules, centre cancellation, and large-scale scheduling remain future implementation work.



\## 7. Examination Scoring



The Results Service currently supports the following question-level rules:



| Candidate response | Score |

|---|---:|

| Correct answer | +1 |

| Incorrect answer | -0.25 |

| Unanswered question | 0 |

| Dropped question | +1 |



For multiple-correct-answer questions, the current implementation compares the selected answer set with the configured correct answer set.



The scoring endpoint creates a draft result. A separate publish endpoint changes the result status to published.



The candidate-facing result endpoint only returns published results.



Result revisions are recorded when an existing result is recalculated.



\*\*Important limitation:\*\* The current normalized score is a placeholder equal to the raw score. The actual examination normalization formula and shift-wise statistical processing have not yet been implemented.



\## 8. Reliability and Idempotency



The system uses several basic reliability mechanisms:



\- Database uniqueness constraints.

\- Transactional allocation writes.

\- Existing-allocation checks before creating a new allocation.

\- Persistent RabbitMQ messages.

\- Worker acknowledgements.

\- Dead-letter queues.

\- Separate result publication from result calculation.



Further reliability work is required:



\- Transactional outbox for database-to-message consistency.

\- Publisher confirms.

\- Controlled retry with exponential backoff.

\- Dead-letter replay tooling.

\- Idempotency keys for application and payment operations.

\- Durable notification delivery tracking.

\- Recovery and reconciliation jobs.



\## 9. Storage and Infrastructure



Docker Compose provides the local infrastructure:



\- PostgreSQL for persistent relational data.

\- Redis for future caching and coordination features.

\- RabbitMQ for asynchronous event delivery.

\- SeaweedFS for S3-compatible object storage.



The object storage foundation is available, but examination scan ingestion, image validation, and archival workflows are not yet fully implemented.



\## 10. Security Considerations



The current implementation is a development prototype.



Before production deployment, the platform requires:



\- Candidate and administrator authentication.

\- Role-based access control.

\- Authorization checks on all candidate-specific endpoints.

\- Secure payment gateway integration.

\- Encryption in transit and appropriate encryption at rest.

\- Audit logging for administrative operations.

\- Rate limiting and request validation.

\- Secure file upload validation.

\- Secrets management.

\- Data retention and privacy controls.



The current result publication endpoint is not protected by administrator authentication and must not be exposed as a production administrative interface.



\## 11. Testing Strategy



The planned automated test coverage includes:



1\. Duplicate payment callbacks and payment idempotency.

2\. Centre capacity and deterministic allocation.

3\. Centre cancellation and candidate reassignment.

4\. Resumable admit-card generation.

5\. Candidate photo updates.

6\. Concurrent admit-card downloads.

7\. Interrupted and duplicate scan uploads.

8\. Unreadable scan review.

9\. Objection payments and refunds.

10\. Answer-key revisions and result recalculation.

11\. Worker crash recovery.

12\. Scheduled result publication.

13\. Notification retries.

14\. Normalization corrections.

15\. Late attendance.

16\. Corrupt scan handling.

17\. Event schema compatibility.

18\. Merit-list rebuilding.



These are planned scenarios; they should only be marked complete after automated tests demonstrate the expected behavior.



\## 12. Current Implementation Status



\### Implemented locally



\- React candidate application interface.

\- Three Express backend services.

\- Separate PostgreSQL databases.

\- Prisma database schemas and migrations.

\- RabbitMQ event exchange.

\- Application submission event.

\- Allocation worker with basic capacity checks.

\- Notification worker in demonstration mode.

\- Question-level raw scoring.

\- Draft and published result states.

\- Basic result revision records.

\- Docker Compose infrastructure.

\- Local frontend production build.



\### Partially implemented



\- Event-driven service communication.

\- Allocation idempotency.

\- Dead-letter handling.

\- Result revision and publication workflow.

\- Object storage infrastructure.



\### Not yet implemented



\- Real payment gateway and refund processing.

\- Actual normalization formula.

\- QR-based admit cards.

\- Examination scan ingestion and scoring pipeline.

\- Objection management.

\- Merit-list generation.

\- Candidate authentication and administrator authorization.

\- Production notification delivery.

\- Complete automated scenario test suite.

\- Production-scale load testing.



\## 13. Deployment Approach



For local development, Docker Compose starts the infrastructure dependencies. The backend services, workers, and frontend can then be started using their respective npm scripts.



Production deployment should use independently deployable services, managed PostgreSQL, durable message queues, object storage, centralized logging, monitoring, backups, and automated deployment pipelines.



The current repository should be treated as a working development prototype rather than a production-ready examination platform.

