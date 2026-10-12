# Mobile screen implementation notes

## Scope

The six operational screens plus Sign In and Organization Selection are implemented against typed mocks. Reference: `references/FieldOps Technician Workflow UI Board.png`. Fonts, chalk/graphite surfaces, compact operational rows, rectangular labels, outline tab icons and restrained orange controls reuse the approved design system. Android and iOS are configured; no Next.js console exists.

## Navigation

- Unauthenticated → Sign In.
- Authenticated without a valid active membership → Organization Selection.
- Authenticated with active membership → Today.
- Multiple workspaces can be selected/switched from the organization header or Profile.
- Today and Work Orders open shared job details; checklist, evidence and completion open above tabs.
- Unknown execution destinations display an unavailable state. Inaccessible job IDs do not expose fixture data.

The demo account has two technician memberships. Delta has sample assignments; Coast deliberately has none. These memberships do not grant owner/manager/dispatcher powers. Auth service methods are separated from operational reads and session draft commands. Restarting the JS process signs out; no production credential persistence or JWT handling is simulated.

## Interactive behavior

| Surface     | Supported mock interaction                                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today       | Fixture-date agenda groups, refresh, workspace switch, job navigation                                                                                           |
| Work Orders | Status filtering using returned values, refresh, shared details                                                                                                 |
| Details     | Site/asset context, due information, instructions, session notes, execution links                                                                               |
| Checklist   | Yes/No, text and numeric inputs; validation; partial session drafts; progress                                                                                   |
| Evidence    | Before/After selection, camera permission, capture/review/retake, temporary session photo references, full preview                                              |
| Completion  | Checklist requirement review, links to resolve work, signature drawing/clear/session retention; distinct disabled completion and customer confirmation commands |
| Profile     | Technician and workspace metadata, workspace switching, Settings and Offline / sync status navigation                                                           |

Drafts are scoped to organization/technician/job. Switching workspaces preserves their independent session drafts; sign-out clears them and invalidates pending writes. Back navigation guards unsaved edits. All UI save language distinguishes session retention from durable saving and server confirmation.

## Reference differences required by written specifications

No priority values, mandatory photo counts, customer names, work durations, gallery import, document capture or lifecycle steps are inferred from the board. Search is omitted as specified. No generic “Complete work order” action jumps from work completion to customer confirmation or closure. Requirements and transition permissions remain unapproved, so those commands are disabled and explained. A signature can be previewed independently without confirming service.

## Deferred and unresolved

- Actual authentication, refresh rotation, invitations and backend-enforced membership/RBAC.
- Actor/capability matrix for transitions; blocked/cancelled/recovery behavior.
- Evidence requirements, signature timing/wording/alternative acknowledgement, note policies.
- Final Today date-grouping policy, SLA semantics, priority definitions and historical visibility.
- Durable drafts/media, real connectivity handling, outbox, replay, uploads, conflicts and audit history.
- Production push notifications/delivery preferences, complete service history and management console.
- Production list filtering/pagination. The small fixture list currently consumes mock pages before filtering locally.

## Validation

Run strict TypeScript, lint, formatting, focused tests and Android/iOS production exports. Tests cover invalid credentials/membership, entry routing, active-session restoration, tenant/assignment draft isolation, concurrent evidence drafts, pending writes at sign-out, source-fixture immutability and timezone/date grouping, alongside foundation tests.

Native device/simulator visual, camera, signature, accessibility and keyboard QA has not been performed in this environment. The initial dependency audit still reports 28 advisories; incompatible forced SDK fixes have not been applied. These are mock-phase screens, not a completed production offline workflow.

## Supporting mobile screens

The user has authorized the remaining technician support surfaces. No dependencies were added for this phase.

| Surface               | Supported interaction                                                                                                                                                        |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Notifications         | Virtualized scoped mock list, All/Unread filter, explicit mark read/unread, pull to refresh, related assigned job navigation                                                 |
| Profile               | Signed-in identity, technician record, membership role/organization/timezone, workspace switch, Settings and sync access                                                     |
| Settings              | Session-only default notification view, membership-based workspace selection, confirmed sign-out with draft-loss warning                                                     |
| Site Details          | Customer/address, fictional contact/access notes, equipment navigation, assigned related work orders                                                                         |
| Asset Details         | Asset tag/model/serial, site navigation, scoped sample service history, assigned related work orders                                                                         |
| Offline / sync status | Mock availability controls, live scoped in-memory draft summaries, separate pending/failed demo operations, simulated send/retry, reset sample queue, related job navigation |

Settings and supporting details live above tabs in the protected workspace stack. Existing session entry and eight primary screens remain intact; job details gain direct site/asset links. Offline/error banners now provide access to sync status. Profile's existing preview and sign-out functionality is reachable through the new dedicated screens.

`MobileSupportService` and its adapter centralize support data and commands. Responses are detached, related jobs include every fixture page, and tenant/technician filtering is tested. Notification read-state and per-workspace preference changes last only in the current JS session; sign-out resets them. In-flight notification/queue commands cannot restore cleared state.

New reads use the same loading/empty/error/retry and cached-preview model as existing screens. Newly opened uncached site/asset/notification pages explain unavailability during offline preview. Actual local draft summaries remain visible on sync status without requiring new reads, although the related job's context can be unavailable. Selecting Normal reads restores mock requests. Connection indicators explicitly describe the simulated read mode rather than claiming device network detection.

Demo queue records are independent of actual session drafts. Sending/retrying them only changes demo state and never uploads media, mutates lifecycle, or marks a real draft synchronized. Durable storage/outbox, real network detection, background retry, conflicts, production push, full service history and HTTP integration remain deferred. No new permission matrix or lifecycle rules were introduced.

Validation for this phase includes 15 tests, covering fixture relationships, tenant/assignment isolation, detached results, all-page associations, preference/read-state reset, in-flight sign-out invalidation and demo-queue separation from actual drafts/lifecycle. TypeScript, lint, formatting and Android/iOS bundle exports are required. New screens have not been visually or accessibly tested on physical devices here; the user separately confirmed resolution of the earlier Android status-bar issue.

## Execution navigation correction

The former `jobs/[id]/[screen]` route collided with React Navigation's reserved `screen` parameter. Expo Router's action-payload conversion removes that key, causing the route dispatcher to fall back to “This job screen is unavailable” before any work-order service lookup. Checklist and Evidence shared this issue. Renaming the dynamic segment to `[task]` and using a shared typed `executionHref` fixes all execution links, including links from completion review. Existing public URL paths remain unchanged. Site/Asset `[id]` parameters have no such collision.

The completion review continues reading the same scoped job, checklist definition and session draft (responses, notes, photos, signature). It now also identifies the job title, site and asset. No lifecycle mutations or new completion requirements are introduced; completion and customer-confirmation controls remain disabled. Restart Metro and reload Expo Go after the route-file rename; no native rebuild is needed. Regression checks exercise the installed router's payload conversion, public URL resolution, selected-job draft consistency and non-reserved site/asset IDs. Device navigation still requires confirmation after reload.
