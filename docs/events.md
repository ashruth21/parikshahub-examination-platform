\# ParikshaHub — Event Catalogue



\## 1. Overview



ParikshaHub uses RabbitMQ topic exchanges for asynchronous communication between backend services and background workers.



The messaging package is located at:



`packages/messaging/index.ts`



\## 2. Exchanges



| Exchange | Type | Durable | Purpose |

|---|---|---|---|

| `pariksha.events` | topic | Yes | Application and allocation events |

| `pariksha.dlx` | direct | Yes | Dead-letter messages |



Messages are published as persistent JSON with the `application/json` content type and a timestamp.



\## 3. Event: application.submitted



\*\*Routing key:\*\* `application.submitted`



\*\*Publisher:\*\* Application Service



\*\*Consumers:\*\*

\- Allocation Worker

\- Notification Worker



\### Payload



```json

{

&#x20; "eventId": "unique-event-uuid",

&#x20; "applicationId": "application-uuid",

&#x20; "candidateId": "candidate-uuid",

&#x20; "examCode": "PARIKSHA-2026",

&#x20; "occurredAt": "2026-12-06T10:00:00.000Z"

}

```



\### Processing



1\. Application Service stores the application.

2\. It publishes the event to `pariksha.events`.

3\. Allocation Worker consumes the event.

4\. Notification Worker consumes the same event independently.



\### Validation



Consumers check that the required event identifiers and exam code are strings before processing.



\## 4. Allocation Worker



\*\*Queue:\*\* `application.allocation`



\*\*Dead-letter queue:\*\* `application.allocation.dlq`



\*\*Binding:\*\* `application.submitted`



The worker uses a durable queue and prefetch count of 1.



\### Processing behavior



1\. Parse and validate the incoming event.

2\. Start a database transaction.

3\. Lock centre rows in deterministic order.

4\. Check whether the candidate already has an allocation.

5\. Load configured centres and shifts.

6\. Find an available seat within centre capacity.

7\. Create the allocation.

8\. Publish `allocation.completed` for a newly created allocation.

9\. Acknowledge the incoming message.



If processing fails, the worker rejects the message without requeueing it. The configured dead-letter exchange routes it to `application.allocation.dlq`.



\## 5. Event: allocation.completed



\*\*Routing key:\*\* `allocation.completed`



\*\*Publisher:\*\* Allocation Worker



The current allocation worker publishes this event after a new allocation is successfully created.



\### Payload



```json

{

&#x20; "eventId": "unique-event-uuid",

&#x20; "candidateId": "candidate-uuid",

&#x20; "allocationId": "allocation-uuid",

&#x20; "centreId": "centre-uuid",

&#x20; "centreName": "ParikshaHub Demo Centre",

&#x20; "shiftId": "shift-uuid",

&#x20; "shiftNumber": 1,

&#x20; "seatNumber": 1,

&#x20; "examCode": "PARIKSHA-2026",

&#x20; "occurredAt": "2026-12-06T10:00:00.000Z"

}

```



\*\*Implementation note:\*\* This event is published, but a dedicated consumer for it has not yet been implemented.



\## 6. Notification Worker



\*\*Queue:\*\* `notifications.email`



\*\*Dead-letter queue:\*\* `notifications.email.dlq`



\*\*Binding:\*\* `application.submitted`



The notification worker validates the application event and logs a notification task.



The current implementation does not send actual email or SMS messages. Provider integration and durable delivery tracking are future work.



\## 7. Acknowledgement and Failure Handling



Both workers:

\- Use durable queues.

\- Set prefetch to 1.

\- Acknowledge successfully processed messages.

\- Reject failed messages without requeueing.

\- Configure a dead-letter exchange and queue.



\### Current limitation



There is no controlled retry policy or dead-letter replay tool. A failed message is sent to its dead-letter queue rather than retried automatically.



\## 8. Idempotency



The allocation worker checks for an existing allocation using the unique candidate ID before creating another allocation.



The database also enforces:

\- Unique allocation per candidate.

\- Unique seat number within a centre and shift.



This protects the allocation operation against repeated delivery of the same application event.



The application submission endpoint does not yet implement an idempotency key. Payment idempotency is not implemented.



\## 9. Reliability Improvements Planned



\- Add a transactional outbox to prevent database and event publishing inconsistencies.

\- Use RabbitMQ publisher confirms.

\- Add exponential retry and controlled backoff.

\- Add dead-letter inspection and replay tooling.

\- Introduce versioned event schemas.

\- Track processed event IDs for consumers.

\- Add notification delivery records.

\- Add automated duplicate delivery and worker crash tests.



\## 10. Current Event Inventory



| Event | Publisher | Consumer | Status |

|---|---|---|---|

| `application.submitted` | Application API | Allocation Worker | Implemented |

| `application.submitted` | Application API | Notification Worker | Demo processing |

| `allocation.completed` | Allocation Worker | None currently | Published, no consumer |



This catalogue describes the current repository implementation, not future planned events.

