# FieldOps

PRODUCT REQUIREMENTS DOCUMENT  •  v1.0  •  October 2026

> **Implementation status (December 2026):** This is the original product requirements baseline, not a current delivery checklist. The web and mobile applications now connect to `fieldops-api`; see their READMEs and the mobile [implementation notes](IMPLEMENTATION_NOTES.md) for current service coverage. Requirements such as durable offline completion and production push remain open where noted below.

**Field service execution**

## 1. Product problem

Service teams coordinate jobs through calls and chats, losing evidence, timing, and accountability.

## 2. Users and roles

- Dispatcher: creates and assigns work orders
- Technician: completes assigned work in the field
- Operations manager: monitors SLAs and exceptions
- Customer/contact: acknowledges completed service
## 3. Desired outcomes

- Assign work and capture status changes reliably
- Complete jobs offline with later sync
- Preserve proof of work and customer sign-off
## 4. MVP scope — must ship

- Organization setup, roles and technician invitations
- Customer sites, assets, service categories and work orders
- Job assignment, priority, due dates and status lifecycle
- Technician daily agenda and job detail
- Checklists, notes, before/after photos, customer signature
- Offline queue, sync status and retry/conflict handling
- Push alerts for assignments and changes
- Manager web console: work board and SLA exceptions
## 5. Out of scope / later

- Scheduling optimization
- Inventory consumption and invoicing
- GPS history and live tracking
## 6. Core lifecycle

Draft → Assigned → Accepted → En route → On site → Work completed → Customer confirmed → Closed; cancellation and blocked exceptions are recorded.

## 7. Key screens and surfaces

- Sign in / organization switch
- Today / agenda
- Work order queue
- Work order details
- Site and asset details
- Checklist execution
- Capture evidence / signature
- Offline queue / sync issues
- Notifications / profile
- Manager web: board, assignment, reports
## 8. Core data model

Organization, Membership, Customer, Site, Asset, WorkOrder, Assignment, ChecklistResponse, Evidence, Signature, AuditEvent, SyncOperation. Every tenant-owned record includes organizationId and audit metadata.

## 9. API contract — proposed endpoints

- POST /work-orders
- GET /work-orders?assignedTo=me
- PATCH /work-orders/:id/status
- POST /work-orders/:id/evidence/presign
- POST /sync/batch
- GET /sites/:id/assets
## 10. Business rules and invariants

- Technicians only mutate assigned work orders unless explicitly granted access.
- Status transitions are validated on the server and recorded immutably.
- Each offline mutation carries a client-generated operation ID for idempotency.
- Customer signature is optional only if the job type allows it.
## 11. Non-functional requirements

- Multi-tenant organizations; invitation-only membership; users may belong to multiple organizations.
- JWT access tokens with refresh rotation; server-enforced tenant scoping and RBAC; rate limits; audit events; secure file access; no secrets in client.
- API contract tests, integration tests, permission tests, offline/retry tests, accessibility and device-size QA.
- Performance target: responsive interaction on mid-range Android; paginate long lists; resumable media uploads where needed.
- Accessibility: semantic labels, sufficient contrast, scalable text, and 44pt+ touch targets.
## 12. Technical architecture

Expo / React Native / TypeScript; Node.js / Express / TypeScript; PostgreSQL with Prisma; object storage; background jobs; push notifications. OpenAPI contract and shared DTO schemas; staged mock API before integration.

## 13. Success metrics

- Assignment acceptance time
- On-time completion rate
- Jobs blocked by missing evidence
- Offline sync failure rate
## 14. Visual design direction

Display font: IBM Plex Sans Condensed. Body font: IBM Plex Sans. Palette: Graphite / safety orange / chalk. UI signature: Dense schedule rows, industrial labels, strong status hierarchy; no hero charts. Check licenses before production use.

## 15. Acceptance criteria

- A new organization can onboard invited members and role boundaries are enforced by the API.
- A user can complete the primary workflow end-to-end using persisted data, not hardcoded mocks.
- Invalid transitions return actionable errors and never partially mutate related records.
- Loading, empty, offline, permission-denied, validation and retry states are implemented.
- A manager can inspect activity history and distinguish user actions from system events.
## 16. Delivery milestones

- M0: screen inventory, design tokens, clickable flow, sample realistic data.
- M1: Expo navigation and reusable components, typed mock services.
- M2: Express API, schema/migrations, authentication and organization isolation.
- M3: primary workflow integration, file uploads and audit history.
- M4: offline/retry or real-time features, QA and deployment.
## 17. Risks / open decisions

- Validate the workflow with at least two potential users before expanding scope.
- Choose a single primary persona for first release; secondary admin features may be web-only.
- Decide retention policy for uploaded files and audit logs.
- Set organization plan limits and billing only after MVP usability validation.
