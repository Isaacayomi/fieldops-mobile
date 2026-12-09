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

The app supports two service modes, selected by `EXPO_PUBLIC_API_URL`: when set, authentication and supported operational reads/writes use the FieldOps API; when unset, the app uses fictional in-memory fixtures. In fixture mode, sign in with `amina@fieldops.example` / `fieldops-demo` and choose Delta Plant Services. Do not use fixture credentials against the live API. Profile and the agenda header allow workspace switching.

Implemented surfaces include Sign In, Organization Selection, Today, Work Orders, job details, configurable checklists, camera evidence and completion review/signature preview, plus notifications, profile, settings, site/asset details and sync status. In live mode, auth, assigned work orders, site/asset context, supported lifecycle transitions, checklist submission, evidence upload/metadata and signature submission use the API. Completion/customer-confirmation controls remain governed by the app's approved workflow rules.

Notes and in-progress checklist/evidence/signature drafts are local session state; they are not a durable offline queue. Notification read state/preferences and the sync preview are local/demo behavior. Push delivery, background synchronization and durable offline replay are not implemented. API requests use the signed-in user's token and selected organization; the API remains responsible for authorization.

See [AGENTS.md](AGENTS.md) for architecture and constraints, [screen specifications](docs/SCREEN_SPECIFICATIONS.md) for workflows, and [implementation notes](docs/IMPLEMENTATION_NOTES.md) for validation and remaining decisions.

## Backend API (`fieldops-api`)

`fieldops` (Expo mobile) connects to the standalone `fieldops-api` Express/PostgreSQL service when configured:

- **Local API URL**: `http://localhost:4000` (or your machine's LAN IP when testing on a physical device; Swagger UI at `/docs`).
- **Environment**: Set `EXPO_PUBLIC_API_URL` to the API base URL (the repository `.env.example` includes the deployed API URL). A physical device needs a URL it can reach. Leave it unset to use fixture mode. Do **not** store `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` in the mobile app—only `fieldops-api` signs and verifies JWTs.

See [device QA](DEVICE_QA.md) and [end-to-end testing](E2E_TESTING_GUIDE.md) for live integration setup and verification guidance. API mode requires a valid API account and organization membership; the fictional fixture account is for mock mode only.
