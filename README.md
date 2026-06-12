# GP-ECSAAMS

**GP Schools Examination Control, Security & Anonymous Assessment Management System**

GP-ECSAAMS is an enterprise SaaS monorepo for secure examination operations, anonymised assessment workflows, script custody, attendance, analytics, and AI-assisted administrative automation.

## Monorepo architecture

```mermaid
flowchart LR
  User[School Users] --> Web[Next.js 15 Web App]
  Web --> API[NestJS API Gateway]
  API --> Mongo[(MongoDB Replica Set)]
  API --> Redis[(Redis)]
  API --> AI[AI Gateway Providers]
  API --> Opt[OR-Tools Optimization Service]
  Shared[Shared Types/RBAC/Schemas] --> Web
  Shared --> API
```

## Domain model coverage

```mermaid
flowchart TD
  Security[Users / Roles / Permissions / Audit Logs]
  Students[Students / Identity Vault / Programs / Grades / Subjects]
  Exams[Examinations / Rooms / Room Layouts / Seating Plans / Attendance]
  Assessment[Exam Scripts / Marks / Marking Assignments / Moderation Cases]
  Ops[Notifications / Reports / System Configuration / AI Providers / API Keys]
  Security --> Exams
  Students --> Exams
  Exams --> Assessment
  Assessment --> Ops
```

## Workspace layout

- `apps/api` — NestJS backend with AI gateway, security module, and 23 MongoDB schemas.
- `apps/web` — Next.js 15 frontend with authentication entrypoint, UI primitives, and shared client utilities.
- `packages/shared` — shared types, RBAC matrix, validation schemas, and cryptographic helpers.
- `packages/ui` — shared UI utilities.
- `infrastructure` — Docker and Kubernetes deployment assets.
- `.github/workflows` — CI and deployment automation.

## Technology stack

- **Backend:** NestJS, Mongoose, Passport JWT, Argon2, Swagger
- **Frontend:** Next.js 15, React 19, Tailwind CSS, Zustand, next-themes
- **Shared validation:** Zod
- **Infrastructure:** Docker, Kubernetes, GitHub Actions, MongoDB, Redis
- **Optimization & AI:** OR-Tools service plus multi-provider AI gateway abstraction

## Local development

1. Install dependencies: `npm install`
2. Run the workspace: `npm run dev`
3. Run quality gates: `npm run lint && npm run typecheck && npm run test && npm run build`
4. Start infrastructure services: `docker compose up --build`

## Security foundations in Phase 1

- AES-256-GCM utilities for protected identifiers and secrets
- Argon2id password hashing with optional pepper support
- JWT access and refresh token signing
- Immutable audit logging with seven-year TTL retention
- Anonymous marking model that separates candidate identity from scripts and marks
- RBAC matrix for eight enterprise roles and thirteen protected resources
