# FieldOps architecture and working rules

## Product authority and current boundary

Read `docs/FieldOps_PRD.md`, `docs/DESIGN_SYSTEM.md`, and `docs/SCREEN_SPECIFICATIONS.md` before product work. User-approved refinements override older proposals. Mobile is Expo / React Native / strict TypeScript for Android and iOS. The eventual console is a separate Next.js app consuming Express; do not scaffold it here.

The user has authorized implementation of the six technician screens plus Sign In and Organization Selection using `docs/references/FieldOps Technician Workflow UI Board.png`. Written specifications take precedence for permissions, functionality and accessibility. No web console, public registration, password reset or additional authentication method is authorized.

The entry route redirects based on mock session state. Root protected routes separate Sign In, authenticated organization selection, and the active-workspace stack. Today / Work Orders / Notifications / Profile are tabs; execution screens sit above the tabs. Notifications now lists scoped mock alerts with session-only read state. Profile shows technician/workspace details and links to Settings and Offline / sync status. Settings owns confirmed sign-out and membership switching; Offline / sync status owns availability preview controls.

## Runtime and commands

The official blank TypeScript template selected Expo SDK 57, React 19.2, and React Native 0.86. Router peer dependencies for Reanimated/Worklets are explicitly pinned to the SDK map; React DOM is pinned to the React version to satisfy transitive Router peers, not to enable a web console. Use npm and commit `package-lock.json`. Use `npx expo install` for Expo/native package compatibility. Start with `npm start`, `npm run android`, or `npm run ios`. Native iOS builds require macOS/Xcode. Never claim device QA based on a bundle export.

Checks: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`. Format with `npm run format`. Bundle smoke test: `npx expo export --platform all --output-dir /tmp/fieldops-export` (only configured Android/iOS platforms).

## Directory responsibilities

- `src/app`: thin Expo Router files and root provider composition only.
- `src/features`: auth/session, work orders, checklists, evidence and completion models, hooks, components and screens. Keep route files thin and add new features only when needed.
- `src/shared/theme`: initial light-mode tokens, local bundled font mappings and font readiness context.
- `src/shared/ui`: composable Text, Button, Field and Divider primitives. No network calls or product policy.
- `src/shared/layouts`: safe-area shell. Add keyboard/scroll/footer behavior with actual screen requirements.
- `src/services/contracts`: typed use-case interfaces, independent of React and transport.
- `src/services/mock`: centralized fictional fixtures and read-only mock adapter.
- `src/services/index.ts`: composition boundary for replacing mocks with an HTTP service.
- `tests`: fixture integrity, scope/pagination and configurable checklist validation checks.

Do not put fixture data, transport calls, or sync loops in route files or presentation components. Avoid generic repositories, universal form generators, unnecessary wrapper layers, and empty feature directories.

## Domain constraints

Organizational roles: owner, manager, dispatcher, technician. Detailed permissions await approval before backend implementation. Mock assigned-job filtering is not production authorization. Read-only contracts deliberately omit lifecycle mutations until rules are finalized.

Canonical lifecycle: Draft → Assigned → Accepted → En route → On site → Work completed → Customer confirmed → Closed. Do not add blocked/cancelled/recovery transitions without approval. Lifecycle and SyncStatus are separate types. No evidence count, priority enum, SLA rule, signature waiver, or closure permission is inferred.

Checklist definitions are discriminated unions with `yesNo`, `text`, and `numeric` types. Definitions include configurable required flags and optional text/numeric constraints; components must not hardcode these rules. Yes/No `false` and numeric `0` are valid responses, not missing values. Numeric input parsing belongs at the input boundary; do not coerce blank text to zero. Match responses to item IDs/types and preserve definition version in future persistence contracts.

## Mock data and future integration

Fixtures are fictional, linked by IDs, tenant-scoped, and pinned to 11 October 2026 in Africa/Lagos. This is a reproducible sample clock, not the device clock or an approved date-grouping rule. Sample required checklist flags demonstrate configuration only. Priority, evidence requirements, and signature policies are omitted pending decisions.

Read services remain read-only/in-memory and return detached values. `AuthService` and `MockAuthService` model a session separately from the future backend. Demo credentials and memberships are centralized in `authFixtures.ts`; passwords are fictional public demo values, never real credentials. Session restoration works within the running JS process; app restart requires sign-in. Active workspace is validated against memberships, and changing it remounts the workspace navigator.

`LocalCommandService`/`MockLocalCommands` retain checklist responses, notes, temporary camera-file references and signature paths in memory, keyed by organization, technician and work order. They reject unassigned-job writes, never modify source fixtures or lifecycle status, and clear on sign-out. Generation checks prevent pending commands from restoring cleared data. These are session drafts, not durable device saves, uploads or sync operations. There is no API endpoint configured. Future HTTP adapters must implement approved OpenAPI/shared DTO contracts with runtime boundary validation and backend-enforced tenant/RBAC checks.

Current reads use a small cancellable `useResource` hook; session uses React context and draft changes use an external-store subscription. Introduce TanStack Query with HTTP-backed remote screen queries; introduce Zustand only for actual shared UI needs. Neither is installed speculatively. Durable drafts/outbox and file storage are future work; query caching alone is not offline persistence. Every queued mutation will need an operation ID and original tenant/user context. Advanced replay/conflicts are incremental, but offline completion remains an MVP requirement.

## Visual implementation rules

Use approved chalk/graphite/orange tokens and IBM Plex Sans / Sans Condensed. Fonts are bundled through Expo Google Fonts packages, with system fallback if loading fails. Preserve upstream font licenses. Light mode is initial; no automatic dark palette. Text scales, rows grow, touch targets are at least 44 and preferably 48 logical units. Keep color independent of status meaning. Validate rendered contrast and screen-reader/device behavior in the UI phase.

Current primitives are a starting point, not a fully device-validated design system. Future screens must add semantic focus behavior, keyboard-safe forms, state presentations and capture accessibility as specified. Customer acknowledgement is captured on the technician device; do not invent legal wording or alternative signing policy.

## Foundation verification and known limitations

Foundation checks passed: strict TypeScript, Expo ESLint, formatting, fixture/validation/mock-service tests, and Metro production exports for Android and iOS. No simulator or physical-device QA has been performed. Font exports include only the four selected application weights; upstream licenses are retained in `licenses/`.

The initial dependency audit reports 28 advisories (18 high, 10 moderate) across the Expo/React Native dependency graph. Suggested automated fixes include incompatible SDK downgrades/upgrades; do not use `npm audit fix --force`. Review compatible upstream patches before release. ESLint 9 is used for the SDK's tested configuration; npm flags this major as unsupported, so tooling support should be revisited with the next compatible Expo configuration update.

## Screen phase behavior and review limits

Today uses the fixed fixture clock and organization timezone, grouping overdue dates, today's due dates and undated jobs. This is a mock presentation proposal, not finalized business date/SLA policy. Work Orders filters by statuses actually present in returned records. The small mock list reads its service pages before local filtering; production integration must move pagination/filtering to query/API contracts.

Use `Page`, `Section`, `ActionRow`, `Metadata`, `StatePanel`, `Notice`, `JobRow`, `StatusLabel`, and outline SVG tab icons across screens. Existing typography and controls are reused. `Page` handles safe areas, scrolling, keyboard adjustment and footer actions. Unsaved notes, checklist edits, photo reviews and signature drawings have navigation discard guards.

Camera capture uses Expo Camera and requests only camera permission. Photos are temporary cache files; only references are retained in the session. Do not imply durable retention or upload. Signature paths are drawn through an SVG canvas; capture is separate from customer confirmation. Completion/confirmation controls are intentionally disabled with explanations until the required rules are approved. No signature waiver, required photo count, priority enum, document upload, gallery import or work-duration field has been invented from the visual reference.

Offline / sync status's normal/offline/error controls simulate read availability. They are preview aids, not device connectivity detection. Existing mounted read data can be shown in offline preview; newly opened uncached screens explain unavailability. No persistent outbox or advanced conflict handling is implemented. The full PRD offline workflow remains future work.

Validate on devices before claiming visual parity, native camera reliability, signature gesture quality, screen-reader behavior or keyboard/safe-area correctness. Bundle exports are compilation checks only. Backend RBAC, transition actors, evidence/signature requirements and exception recovery remain unresolved product decisions.

## Screen inset ownership

`ScreenShell` applies `useSafeAreaInsets()` explicitly to its outer View, including top breathing room and landscape side insets. The root provider is seeded with initial window metrics to reduce first-frame overlap. `Page` owns the bounded ScrollView and keyboard adjustment; scroll views disable automatic content inset adjustment because the shell owns it. Today/Work Orders retain a bounded FlatList for virtualization. Pass `tabScreen` on tab destinations so only the navigator applies the bottom tab/home-indicator inset; standalone stack screens and modals retain shell bottom protection. Do not wrap FlatList in ScrollView or add hardcoded status-bar heights.

`ScreenAppearanceProvider` keeps navigator/status-bar chrome aligned with the focused screen's opaque hex `backgroundColor`. `ScreenShell` (and `Page`) accepts that color and paints the full viewport including safe-area padding. Native stack options and Expo StatusBar share contrast-derived icon styling; do not use OS `auto` to infer contrast with a custom screen background. Only focused screens update chrome so returning through the stack restores it. The initial session-loading shell opts out because it sits outside navigation. This does not add a dark application theme; callers changing a screen background must also style its content appropriately.

## Launch branding asset boundary

Reuse `shared/brand/Brand` in launch/loading surfaces. The user explicitly authorized reference-mark reconstruction: `assets/brand/fieldops-mark.svg` is the geometry source, with contour/colour limits documented in `docs/BRANDING.md`. Regenerate PNG derivatives with `npm run brand:assets`; do not hand-edit generated assets or substitute a generic icon. Brand shows mark, wordmark and approved tagline; native splash shows the mark on chalk. Preserve proportions; do not add delays or change session routing for brand exposure. Native splash/icon appearance requires release-build verification. Installing the splash package raised the reported dependency audit total to 29 (18 high, 11 moderate); do not apply incompatible forced fixes.

The appearance provider also applies the focused background to the native window through `expo-system-ui`; React view backgrounds and status-bar icon style alone do not paint the underlying Android window. `app.json` sets the initial native background to chalk and explicitly registers the SystemUI plugin. Preserve this shared ownership without adding status-bar-height padding or changing inset handling. Native configuration changes require a new build; device verification remains necessary.

`SystemStatusBar` owns the single root status-bar component. On Android API <35 it uses React Native's transparent + translucent legacy props together, so older Expo Go hosts can draw the existing chalk shell behind the bar; it does not add/remove safe-area padding. Native edge-to-edge hosts ignore these legacy props. Android 15+ and iOS retain Expo StatusBar. The Expo status-bar plugin supplies initial dark icons/visible state, including its Expo Go manifest settings. App-config native theme changes do not rebuild Expo Go; older-host runtime fixes require a full reload, not a FieldOps APK rebuild. Do not claim physical-device resolution from exports alone.

## Supporting mobile surfaces

Notifications, expanded Profile, Settings, Site Details, Asset Details and Offline / sync status are authorized and implemented. Add settings/sync/site/asset routes only inside the protected workspace stack; keep tabs unchanged. Job details link to sites/assets; sites link to equipment; notifications and related records open the existing job route. Connection preview banners link to sync status without linking that screen to itself.

`MobileSupportService` is the typed composition boundary for supporting reads and session-only notification/preference/demo-queue commands. `mobileFixtures.ts` centralizes alerts, site contacts/notes, equipment identification, past service summaries and simulated operations. Associated work orders are filtered to the active technician across all mock pages. Tenant filtering is fixture behavior, not a production permission policy; asset/site records retain the existing tenant-scoped read behavior. History is explicitly limited sample history, not a complete audit log.

Default notification view (All/Unread) is a per-workspace session preference. Mark read/unread is explicit; opening a related job does not silently change it. Push permissions/delivery and backend preferences are deferred. Sign-out clears these states, and generation checks invalidate pending notification/demo-queue writes.

`LocalCommandService.listDrafts` exposes detached scoped in-memory drafts, allowing the sync screen to show them even when new mock reads are unavailable. The separate demo queue contains no actual captured files/drafts; simulate sending/retry removes a sample record only. Reset restores samples. Neither action uploads, persists or changes lifecycle. Never call a demo retry a successful real sync. Device connectivity detection and durable synchronization remain future work.

New screens reuse Page/ScreenShell and existing token geometry. Notifications uses a bounded FlatList; smaller detail/demo lists scroll through Page. Use selected accessibility state on selectable Buttons. Validate supporting surfaces on physical devices, with enlarged text, screen readers and offline/error previews before claiming UI QA.

Execution routes use `jobs/[id]/[task]` with `executionHref` for checklist/evidence/completion navigation. Never use `screen`, `params`, `initial` or `state` as dynamic route parameter names: Expo Router/React Navigation reserve them. The URL remains `/jobs/<id>/completion` (or checklist/evidence). The route validates the task and passes the same job ID to existing scoped read/draft hooks. Completion and confirmation remain disabled pending approved business rules.
