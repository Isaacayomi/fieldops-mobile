# FieldOps mobile

Technician-first Expo / React Native / strict TypeScript application for Android and iOS.

```sh
npm ci
npm start
npm run typecheck
npm run lint
npm run format:check
npm test
```

Sign in with the fictional demo account shown on Sign In: `amina@fieldops.example` / `fieldops-demo`. Choose Delta Plant Services to explore assigned jobs, or Coast Facilities for an empty workspace. Active sessions enter Today; Profile and the agenda header allow workspace switching. Session state and drafts are cleared by sign-out or app restart.

Implemented surfaces: Sign In, Organization Selection, Today, Work Orders, job details, configurable checklists, camera evidence and completion review/signature preview. Notifications remains a labeled placeholder. Profile includes explicit offline/error preview controls. No public registration, password reset or other sign-in method is included.

All authentication and operational services are mocks. Checklist/note/photo/signature interactions retain session drafts only. Lifecycle changes, customer confirmation, durable offline storage, uploads, push notifications and backend authorization are not connected. Completion commands remain disabled pending approved business rules.

See [AGENTS.md](AGENTS.md) for architecture and constraints, [screen specifications](docs/SCREEN_SPECIFICATIONS.md) for workflows, and [implementation notes](docs/IMPLEMENTATION_NOTES.md) for validation and remaining decisions.

## Backend API (`fieldops-api`)

`fieldops` (Expo mobile) is designed to connect to the standalone `fieldops-api` Express/PostgreSQL service:
- **Local API URL**: `http://localhost:4000` (or your machine's LAN IP when testing on a physical device; Swagger UI at `/docs`).
- **Environment**: Configure `EXPO_PUBLIC_API_URL` to point to `fieldops-api`. Do **not** store `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` in the mobile app—only `fieldops-api` signs and verifies JWTs.
