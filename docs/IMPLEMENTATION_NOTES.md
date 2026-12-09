# Mobile screen implementation notes

## Scope

The technician app supports live API and fixture modes. Set `EXPO_PUBLIC_API_URL` for API-backed authentication and supported operational reads/writes; leave it unset for fictional in-memory fixtures. The Next.js dispatcher console is maintained in the separate `fieldops-web` repository. Fonts, chalk/graphite surfaces, compact operational rows, rectangular labels, outline tab icons and restrained orange controls reuse the approved design system.

## Navigation

- Unauthenticated → Sign In.
- Authenticated without a valid active membership → Organization Selection.
- Authenticated with active membership → Today.
- Multiple workspaces can be selected/switched from the organization header or Profile.
- Today and Work Orders open shared job details; checklist, evidence and completion open above tabs.
- Unknown execution destinations display an unavailable state. Inaccessible job IDs do not expose fixture data.

In fixture mode, the fictional demo account has two technician memberships. Delta has sample assignments; Coast deliberately has none. These memberships do not grant owner/manager/dispatcher powers and must not be used against live API mode. The live auth service restores and manages API sessions; the API enforces membership and permissions.

## Interactive behavior

| Surface     | Supported interaction                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today       | Fixture-date agenda groups for sample records; API-backed assigned jobs in live mode; refresh and workspace switch                                               |
| Work Orders | API-backed assigned work and status filtering in live mode; fixture adapter in mock mode                                                                         |
| Details     | Site/asset context and work-order data; notes remain local drafts                                                                                               |
| Checklist   | Yes/No, text and numeric inputs; validation and local partial drafts; supported submission uses API in live mode                                                  |
| Evidence    | Before/After selection, camera permission, capture/review/retake; explicit upload action uses API in live mode                                                    |
| Completion  | Checklist requirement review, links to resolve work, signature drawing/clear/session retention; distinct disabled completion and customer confirmation commands |
| Profile     | Technician and workspace metadata, workspace switching, Settings and Offline / sync status navigation                                                           |

Drafts are scoped to organization/technician/job. Switching workspaces preserves their independent session drafts; sign-out clears them and invalidates pending writes. Back navigation guards unsaved edits. All UI save language distinguishes session retention from durable saving and server confirmation.

## Reference differences required by written specifications

No priority values, mandatory photo counts, customer names, work durations, gallery import, document capture or lifecycle steps are inferred from the board. Search is omitted as specified. No generic “Complete work order” action jumps from work completion to customer confirmation or closure. Requirements and transition permissions remain unapproved, so those commands are disabled and explained. A signature can be previewed independently without confirming service.

## Deferred and unresolved

- Invitations and auth flows not exposed by the current API; live authentication, token refresh and backend membership/role checks are implemented.
- Actor/capability matrix for transitions; blocked/cancelled/recovery behavior.
- Evidence requirements, signature timing/wording/alternative acknowledgement, note policies.
- Final Today date-grouping policy, SLA semantics, priority definitions and historical visibility.
- Durable drafts/media, real connectivity handling, outbox, replay, uploads, conflicts and audit history.
- Push notification delivery and complete mobile service history; management-console capabilities live in the separate web app.
- The fixture-mode list consumes mock pages before local filtering; live list queries use the API service.

## Validation

Run strict TypeScript, lint, formatting, focused tests and Android/iOS production exports. Tests cover invalid credentials/membership, entry routing, active-session restoration, tenant/assignment draft isolation, concurrent evidence drafts, pending writes at sign-out, source-fixture immutability and timezone/date grouping, alongside foundation tests.

Native device/simulator visual, camera, signature, accessibility and keyboard QA has not been performed in this environment. The initial dependency audit still reports 28 advisories; incompatible forced SDK fixes have not been applied. API integration does not constitute device QA or a completed production offline workflow.

## Supporting mobile screens

The user has authorized the remaining technician support surfaces. No dependencies were added for this phase.

| Surface               | Supported interaction                                                                                                                                                        |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Notifications         | Assigned-work-derived items in live mode or fixture alerts in mock mode; read state remains local, with All/Unread filter and related job navigation              |
| Profile               | Signed-in identity, technician record, membership role/organization/timezone, workspace switch, Settings and sync access                                                     |
| Settings              | Session-only default notification view, membership-based workspace selection, confirmed sign-out with draft-loss warning                                                     |
| Site Details          | API site/customer/address/equipment context in live mode; fixtures in mock mode                                                                                   |
| Asset Details         | API asset/site/related work context in live mode; sample history remains fixture/demo data                                                                        |
| Offline / sync status | Preview controls and local draft summary; demo queue simulation only, not a real outbox or sync client                                                            |

Settings and supporting details live above tabs in the protected workspace stack. Existing session entry and eight primary screens remain intact; job details gain direct site/asset links. Offline/error banners now provide access to sync status. Profile's existing preview and sign-out functionality is reachable through the new dedicated screens.

`MobileSupportService` and its live/mock adapters centralize support data and local commands. In live mode, site/asset context and assigned work are API-backed; notification items derive from assigned API work. Notification read-state and per-workspace preference changes remain local; sign-out resets them.

Reads use loading/empty/error/retry states. In fixture preview, newly opened uncached site/asset/notification pages explain unavailable simulated reads; selecting Normal restores fixture requests. API mode uses the configured backend. The sync screen can show local draft summaries, but the related live job context may be unavailable without a network connection. Connection indicators describe preview mode and do not claim device network detection.

Demo queue records are independent of actual local drafts. Sending/retrying them only changes demo state and never uploads media, mutates lifecycle, or marks a real draft synchronized. Durable storage/outbox, real network detection, background retry, conflicts, production push and full service history remain deferred. API support does not imply that every offline or completion workflow is implemented.

Validation for this phase includes 15 tests, covering fixture relationships, tenant/assignment isolation, detached results, all-page associations, preference/read-state reset, in-flight sign-out invalidation and demo-queue separation from actual drafts/lifecycle. TypeScript, lint, formatting and Android/iOS bundle exports are required. New screens have not been visually or accessibly tested on physical devices here; the user separately confirmed resolution of the earlier Android status-bar issue.

## Execution navigation correction

The former `jobs/[id]/[screen]` route collided with React Navigation's reserved `screen` parameter. Expo Router's action-payload conversion removes that key, causing the route dispatcher to fall back to “This job screen is unavailable” before any work-order service lookup. Checklist and Evidence shared this issue. Renaming the dynamic segment to `[task]` and using a shared typed `executionHref` fixes all execution links, including links from completion review. Existing public URL paths remain unchanged. Site/Asset `[id]` parameters have no such collision.

The completion review continues reading the same scoped job, checklist definition and session draft (responses, notes, photos, signature). It now also identifies the job title, site and asset. No lifecycle mutations or new completion requirements are introduced; completion and customer-confirmation controls remain disabled. Restart Metro and reload Expo Go after the route-file rename; no native rebuild is needed. Regression checks exercise the installed router's payload conversion, public URL resolution, selected-job draft consistency and non-reserved site/asset IDs. Device navigation still requires confirmation after reload.
