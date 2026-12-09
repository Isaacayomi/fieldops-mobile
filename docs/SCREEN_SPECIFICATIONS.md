# Technician mobile screen specifications

Status: visual foundation and navigation direction approved; unresolved behavior decisions remain pending. Date: 11 October 2026.

Sources: [PRD v1.0](FieldOps_PRD.md), approved mobile-first direction, and [Design system](DESIGN_SYSTEM.md). Applies to Android and iOS. This document specifies six operational screens plus the approved Sign In and Organization Selection entry flow, not the future Next.js console. All samples below are illustrative fixture content, not business rules.

> **Implementation status (December 2026):** The mobile app now has live API services when `EXPO_PUBLIC_API_URL` is configured, with fixture mode available when it is unset. The API-backed auth and operational paths are summarized in [implementation notes](IMPLEMENTATION_NOTES.md). The original boundary and mock-auth statements later in this design specification describe the earlier prototype phase; they are retained as design history. Durable offline sync, push delivery and device QA remain separate outstanding work.

## Shared workflow and constraints

The PRD lifecycle remains:

`Draft → Assigned → Accepted → En route → On site → Work completed → Customer confirmed → Closed`

Work-order detail is the hub. Checklist, evidence, and completion return to that hub without losing saved work. Notifications may deep-link to it after organization and access checks. Only assigned work is mutable by a technician unless explicit access has been granted. Roles are owner, manager, dispatcher, and technician; no mobile administrative authority is inferred from a role name.

Each service result should provide enough information to render authorized actions, requirements, current server status, local pending changes, and freshness. The client can guide the user, but server validation remains authoritative. Do not infer authorization from a tab, local status label, or organization route.

Lifecycle status and local synchronization state are distinct. Pending local events are not immutable server audit events. Device capture timestamps must not be presented as server acceptance timestamps.

### Shared navigation and save behavior

- Today and Work Orders are tab destinations. Each opens the same work-order detail screen.
- Execution screens display the job reference and a Back control; tabs are hidden during focused execution.
- Save progress durably where supported. Back returns immediately after a successful save; if a save fails or an unsaved photo/signature exists, offer Stay, Retry save where applicable, and explicit Discard.
- Returning from a child screen updates the relevant section and retains the detail scroll position.
- Preserve list position and applied filters on Back. Switching organizations must never replay pending operations into the new organization.
- Foreground refresh retains content. Initial errors, partial section errors, access denial, and offline unavailability have distinct messages.

## 1. Today / Work Agenda

### Information hierarchy

1. Active organization and “Today” with an explicit local date.
2. Connectivity/pending work, when relevant.
3. Assigned work for the day, showing the most actionable job information.
4. Due time/date, lifecycle, site, priority, and work-order reference.

Proposed grouping: overdue, due today, and assigned without a due date. This needs approval because the PRD defines due dates, not scheduled visit windows. Do not fabricate appointment times, estimated travel times, or an optimized route. Jobs due on another day remain accessible through Work Orders.

### Layout composition

Compact organization header → title/date → conditional sync banner → section headings with job counts → ruled job list → mobile tab bar. Counts describe the visible groups, not a dashboard KPI strip.

Example row:

```text
Due 10:30                         Assigned
WO-1048  ·  Pump inspection
North depot · Pump P-07
[priority supplied by service]
```

If only a date exists, show the date; do not manufacture a time. Default proposed ordering is earliest due first, with a stable tie-breaker. Date boundaries/timezone require approval.

### Navigation and interactions

Tap a row to open details. Pull to refresh when online; offline refresh retains cached data and explains its freshness. A sync banner opens the queue surface when available. Organization selection belongs to the shell. No swipe-to-complete or lifecycle action embedded in a scroll row.

### Actions and reusable components

- Primary: Open assigned job through the job row.
- Secondary: Refresh; View sync issues when applicable.
- Components: ScreenShell, JobRow, SectionHeader, DueLabel, StatusLabel, SyncBanner, StatePanel.

### States

| State           | Presentation / recovery                                                    |
| --------------- | -------------------------------------------------------------------------- |
| Loading         | Header/date remain; row skeletons with loading announcement                |
| Empty           | “No work due today”; Open Work Orders to see other assignments             |
| Error           | Initial failure: Retry; refresh failure: retain rows with inline warning   |
| Offline         | Cached agenda with last refresh; uncached agenda explains unavailable data |
| Pending changes | Relevant row shows pending sync, separate from lifecycle                   |
| Access denied   | Explain organization/membership issue; return to organization selection    |

## 2. Work Orders

### Information hierarchy

1. “Work orders” and assigned-work scope.
2. Filter control and active filter summary.
3. Paginated list with due value, title, site, reference, lifecycle, and priority.
4. Result/loading information at the end of the list.

### Layout composition

Stacked title and scope → filter bar → compact active-filter summary → ruled JobRows. Use the same row anatomy as Today. No board columns on mobile, totals dashboard, or create-work-order button in this technician specification.

Proposed filters: lifecycle, priority values supplied by the service, and due-date range. Proposed default sort: due date ascending, undated work last. Whether Closed/Cancelled work is included by default and its history window requires approval. Search is not specified by the PRD and is not added here.

### Navigation and interactions

Open FilterSheet, edit draft selections, Apply or Cancel; Reset clears filters. Preserve applied filters during navigation. Tap a row for details. Paginate without replacing existing rows; offer a labeled Load more fallback when automatic pagination fails. Do not silently claim a cached filtered list is exhaustive.

### Actions and reusable components

- Primary: Open a work order.
- Secondary: Filter, Reset filters, Refresh, Load more/retry page.
- Components: ScreenShell, FilterSheet, FilterSummary, JobRow, InlineError, StatePanel.

### States

| State                 | Presentation / recovery                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------- |
| Loading               | Initial skeleton list; pagination uses a footer indicator                                   |
| Empty assignment list | “No assigned work orders” with Refresh                                                      |
| Empty filtered list   | “No matching work orders” with Reset filters                                                |
| Error                 | Initial Retry; page failure retains existing rows and offers Retry page                     |
| Offline               | Saved results only, freshness and incomplete-list disclosure; no network pagination         |
| Permission changed    | Remove inaccessible navigation/actions after refresh; explain access denial if already open |

## 3. Work Order Details

### Information hierarchy

1. Reference, job title, lifecycle, priority, due value.
2. Next authorized lifecycle action and outstanding prerequisites.
3. Site/address, customer/contact, asset, and service category.
4. Work instructions, checklist, notes, before/after evidence, acknowledgement.
5. Activity history and synchronization details.

### Layout composition

Back + reference header → conditional sync banner → title/status block → due/priority metadata → site/asset section → instructions → checklist summary → notes → evidence summary → acknowledgement → activity preview. A bottom action area holds the single next authorized lifecycle action.

Sections use rules and aligned metadata, not individual elevated cards. A checklist summary shows response progress without claiming that response count alone satisfies completion. Evidence summary separates Before and After and shows local/upload states.

### Navigation and interactions

Site/asset rows open their detail surfaces when available. Checklist, evidence, and completion rows open the corresponding execution screens. Activity opens the full history surface; show user/system distinctions. Notes use an inline editor with Save note and saved/pending feedback. Note editing/deletion policy remains undecided; do not expose it by default.

Proposed action labels, contingent on approved permissions:

| Current lifecycle  | Candidate next action                                  |
| ------------------ | ------------------------------------------------------ |
| Assigned           | Accept job                                             |
| Accepted           | Mark en route                                          |
| En route           | Mark on site                                           |
| On site            | Review completion                                      |
| Work completed     | Capture acknowledgement                                |
| Customer confirmed | Show confirmation; expose Close job only if authorized |
| Closed             | No lifecycle mutation action                           |
| Draft              | No technician action inferred                          |

Simple progress transitions can submit directly with busy feedback. Completion is reviewed separately. No automatic transition based on checklist completion, camera use, or GPS. Invalid transitions retain current work and explain the server's rejection; refresh authorized options.

### Actions and reusable components

- Primary: Next authorized lifecycle action, or Review completion.
- Secondary: Execute checklist, Add evidence, Save note, View site/asset, View activity.
- Components: ExecutionShell, MetadataRow, StatusLabel, DueLabel, ChecklistSummary, EvidenceTile, NoteField, ActivityRow, SyncBanner, action area.

### States

| State            | Presentation / recovery                                                              |
| ---------------- | ------------------------------------------------------------------------------------ |
| Loading          | Stable reference header; structural section skeletons                                |
| Empty sections   | “No checklist for this job” or “No photos saved”; never use a blank panel            |
| Missing job      | “Work order unavailable”; return to originating list                                 |
| Partial error    | Retry failed section without hiding available instructions                           |
| Transition error | Persistent inline error near action; keep data and allow review/retry as appropriate |
| Offline cached   | Saved context and locally supported actions; pending state explicitly labeled        |
| Offline uncached | Explain job cannot be opened offline; Back and Retry                                 |
| Access revoked   | Stop mutations; explain access change and preserve pending work per approved policy  |

## 4. Checklist Execution

### Information hierarchy

1. Job reference and checklist title.
2. Answered/required progress with local-save status.
3. Ordered checklist items, instructions, response controls, validation.
4. Remaining requirements and return action.

### Layout composition

Back + reference → “Checklist” → progress text → sequential ruled items → bottom Done action. Each item has a stable label, instructions if provided, required marker if supplied, response control, and saved/error text. Long checklists scroll naturally; avoid one-question-per-page overhead.

Approved initial response types are Yes/No, text, and numeric input. Definitions remain configurable and separate from presentation components in `src/features/checklists/model.ts`; validation is in `validation.ts`. Yes/No has unanswered, Yes, and No states; No is a valid answer, not an automatic failure. Text supports configured required/max-length rules. Numeric supports configured units and bounds; zero is a valid response, blank is unanswered, and non-finite input is invalid. Do not introduce pass/fail or not-applicable semantics. Mandatory flags in fixtures are sample configuration, not an organization-wide policy.

### Navigation and interactions

Changing a response saves locally when supported, with explicit saving/saved feedback. Done returns to details after pending writes settle; it does not mark work completed. Incomplete checklists may be left and resumed. Review highlights missing mandatory responses and moves focus to the first invalid item. Cross-field conditions require approved definitions.

### Actions and reusable components

- Primary: Done (return to job, not lifecycle completion).
- Secondary: Back; Retry failed save.
- Components: ExecutionShell, ChecklistRow, requirement marker, FormField, save-status text, InlineError.

### States

| State                      | Presentation / recovery                                                     |
| -------------------------- | --------------------------------------------------------------------------- |
| Loading                    | Ordered item skeletons; disable response controls until definitions load    |
| Empty                      | “No checklist is attached to this job”; Back to job                         |
| Fetch error                | Retry; keep saved responses visible where possible                          |
| Validation                 | Error beside affected item; summary when reviewing completion               |
| Save failure               | Keep entered response; “Not saved” with Retry; guard exit against data loss |
| Offline                    | Use downloaded definition/responses; durable changes show pending sync      |
| Missing offline definition | Explain checklist unavailable; do not fabricate items                       |

## 5. Evidence Capture

### Information hierarchy

1. Job reference and Before/After context.
2. Existing photo evidence and any contract-provided requirements.
3. Capture/review surface.
4. Local-save and upload status per photo.

### Layout composition

Evidence entry screen: reference header → Before/After sections → practical thumbnail grid with labels/status → Add photo. Photo capture: native-feeling full-screen viewfinder with Back, context label, accessible shutter, and camera-switch control when available. Review: large preview → Retake and Save photo.

Before/After is chosen explicitly before capture. Changing context requires a clear selection; do not infer it from the current lifecycle. Camera content uses native dark chrome as needed for legibility; no decorative overlays.

### Navigation and interactions

Ask for camera permission on capture entry. A captured photo is a temporary draft until Save photo commits the file and its metadata. Only then show “Saved on device”. Upload is a separate operation with progress/retry. Retake replaces the unsaved capture. Back from review warns before discarding an unsaved capture. Tapping a thumbnail opens a full preview and upload details.

Photo import, annotation, compression thresholds, replacement/removal after saving, count limits, and required Before/After counts are unresolved. Do not add these controls or enforce invented limits. System permission or storage failure must never create an evidence record that falsely implies a valid saved file.

### Actions and reusable components

- Primary: Add photo → Capture → Save photo, depending on stage.
- Secondary: Retake, Back/Cancel capture, Review photo, Retry upload, Open settings after denied permission.
- Components: ExecutionShell, EvidenceTile, evidence-context selector, CameraControls, PhotoReview, UploadStatus, permission StatePanel.

### States

| State                      | Presentation / recovery                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| Loading                    | Evidence placeholders; camera initialization label in capture                               |
| Empty                      | “No before photos” / “No after photos” and Add photo                                        |
| Camera denied/unavailable  | Explanation, settings where available, Back; no fake capture affordance                     |
| Save/storage error         | Keep temporary capture if possible; explain not saved; Retry or explicit Discard            |
| Upload error               | Saved photo remains visible; failed upload label and Retry                                  |
| Offline                    | Capture/save locally when supported; “Upload pending”; remote-only media may be unavailable |
| Partial media availability | Keep available thumbnails; individual file error rather than whole-screen failure           |

## 6. Job Completion

### Information hierarchy

1. Job reference, current lifecycle, and completion stage.
2. Requirements review: checklist, notes if required by approved policy, evidence, acknowledgement.
3. Direct links to resolve missing requirements.
4. Explicit completion/acknowledgement action and save/sync outcome.

### Layout composition

Reference header → “Review completion” → ruled requirement rows → work summary → primary action area. After work completion, show “Customer acknowledgement” with the captured work summary and signature entry. Signature opens a focused canvas with instructions, Clear, Cancel, and Save signature. No legal attestation text is invented here.

Completion is a staged surface, not a single “Finish” button that jumps several lifecycle states. Pending offline stages must remain visibly provisional.

### Navigation and interactions

1. Review requirements supplied by the agreed job contract. Missing requirement rows link to checklist/evidence and return here afterward.
2. “Mark work completed” submits the Work completed transition once prerequisites are satisfied. If offline-supported, enqueue durably and explain that server confirmation is pending.
3. Capture customer acknowledgement on this device. Preserve the signature draft safely when supported; Save signature must not silently imply Customer confirmed.
4. “Confirm customer acknowledgement” performs the approved acknowledgement/transition command. Signature association and transition need an atomic server contract to prevent partial confirmation.
5. Show distinct outcome text: server-confirmed, saved locally pending sync, or failed. Return to job details. Do not automatically close the job.

The exact ordering of mandatory signature capture relative to Work completed requires approval. The stage proposal preserves the PRD sequence but must not imply that signature can always be deferred. If a job type requires signature before work completion, the requirement review must enforce that approved rule instead.

Only offer signature omission if the job type explicitly allows it. The omission label/reason requirements need approval. Customer unavailable, refusal, inability to sign, and offline validation failure do not automatically qualify for omission.

### Actions and reusable components

- Primary: Mark work completed; then Confirm customer acknowledgement, when each is allowed.
- Secondary: Fix requirement, Edit pending inputs where permitted, Clear unsaved signature, Cancel signature, Back to job.
- Components: ExecutionShell, CompletionRequirementRow, job summary, SignatureCanvas, ConfirmDialog where consequences warrant it, SyncBanner, InlineError.

### States

| State                             | Presentation / recovery                                                                   |
| --------------------------------- | ----------------------------------------------------------------------------------------- |
| Loading                           | Requirement skeletons; no enabled completion command before requirements load             |
| No checklist/evidence requirement | Explicit “Not required for this job” only when the service confirms it                    |
| Missing requirement               | Specific unmet item and link to resolve; completion action explains its disabled state    |
| Validation/transition error       | Preserve inputs; show actionable server error and refresh requirements/status             |
| Signature save failure            | Retain drawing if possible; explain not saved; Retry or Cancel                            |
| Offline                           | Downloaded requirements only; durable pending commands shown separately from server state |
| Conflict or lost permission       | Stop dependent submissions; Review issue rather than overwrite; preserve captured work    |
| Already completed/confirmed       | Show current state without duplicate submission; return to job                            |

## Exception and recovery transitions — separate approval required

These are candidate behaviors for product review, not additions to the canonical lifecycle. No executable blocked/cancelled/recovery controls should be implemented until their semantics and permissions are approved.

| Situation                            | Proposed interaction                                                     | Unresolved rule                                                                                            |
| ------------------------------------ | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Technician cannot proceed            | “Report blocked” with reason and confirmation; keep evidence/notes       | Is blocked a flag or lifecycle state? Which source states and reasons are allowed? Does it pause SLA time? |
| Work is cancelled                    | Show actor, reason, timestamp; prevent incompatible actions              | Who can cancel, from which states, and can technician request cancellation?                                |
| Block is resolved                    | “Resume work” with recovery event                                        | Resume prior state or a specific state? Who authorizes recovery?                                           |
| Cancelled work must resume           | Explain cancellation and direct to authorized intervention               | Can it reopen, or is a new work order required?                                                            |
| Job is reassigned while offline      | Preserve pending records, stop incompatible replay, surface review issue | Who resolves old technician work, evidence ownership, and access?                                          |
| Server rejects an offline transition | Keep captured work and expose issue details                              | Which retry/correction actions are allowed, and who can resolve them?                                      |

Do not label a transient network failure as a blocked business job. Do not offer silent status rollback, automatic reopening, or destructive discard as conflict resolution.

## Approval questions and dependency register

| Decision                                                                                        | Affected surfaces / implementation dependency    |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Today membership, ordering, date timezone, undated and overdue treatment                        | Today grouping and due labels                    |
| Priority enum; historical visibility/default filters                                            | Today and Work Orders                            |
| Actor/capability matrix for each lifecycle transition and explicit extra access                 | Detail actions; backend permission specification |
| Checklist required rules and versioning (initial Yes/No, text, numeric types approved)          | Checklist and completion validation              |
| Mandatory evidence counts/types; note requirements                                              | Evidence and completion validation               |
| Signature timing, acknowledgement wording, omission/alternative policy, signer fields           | Completion and customer interaction              |
| Block/cancel/recovery rules above                                                               | Exception controls and status rendering          |
| Offline actions in each delivery increment, download scope, session expiry, replay dependencies | All offline states; no unsupported save promises |
| Retention, local device protection, logout and access-revocation handling                       | Photos, signatures, drafts and pending work      |
| Evidence removal/replacement and capture/import limits                                          | Evidence controls and contract                   |

These decisions do not prevent reviewing visual hierarchy, row layouts, typography, and navigation now. They must be resolved before implementing the behavior that depends on them.

## Design review scenarios

1. An assigned job is opened from Today, accepted, progressed through En route and On site, and returned to the same agenda position.
2. A long checklist is partially answered, left, reopened, and reviewed with missing mandatory responses.
3. Before and After photos are captured with permission allowed, denied, and a local storage failure.
4. A cached job is worked offline; local saves remain distinct from server confirmation after restart and reconnect.
5. Completion review links to missing evidence, returns without lost state, and captures acknowledgement on the technician's device.
6. A server transition rejection or reassignment stops dependent actions without losing collected work.
7. Long site names, enlarged text, screen readers, keyboard visibility, Android Back, iOS Back, and device safe areas remain usable.

Original prototype boundary: mobile foundation scaffolding, typed read services, primitives and fixtures were initially authorized. The API integration and separate Next.js console have since been implemented; advanced offline sync remains outstanding.

## Foundation refinement

Initial response types and light mode are approved. Centralized fictional fixtures live in `src/services/mock/fixtures.ts`, with linked customers, sites, assets, technicians, work orders and versioned checklist definitions. The sample clock is fixed for reproducibility; it is not a runtime date policy. Six-screen scope and future tab/stack navigation remain unchanged. Foundation scaffolding is authorized; product screens now use the approved reference in `references/FieldOps Technician Workflow UI Board.png`.

## Approved session entry extension

Sign In uses the existing light theme, restrained FieldOps heading, labeled email/password inputs, one primary Sign in action, inline validation/error feedback and keyboard-safe scrolling. Demo credentials are sourced from centralized mock authentication fixtures. No registration, password reset or extra authentication method is exposed.

Organization Selection shows the authenticated identity and available membership rows with organization name, role and active indicator. Selecting a valid membership opens Today; selection errors preserve the list. Empty membership state advises contacting the organization owner. Workspace switching is available from the shared agenda header and Profile.

The root entry is session-aware: no session → Sign In; valid session without active membership → Organization Selection; valid active membership → Today. Initial restoration has loading/retry states. Fixture authentication remains separate from live backend authentication, which is selected when `EXPO_PUBLIC_API_URL` is configured. Fixture sessions are session-only; live session restoration is handled by the API auth service.

The screen implementation phase is now authorized by the attached implementation brief. See `IMPLEMENTATION_NOTES.md` for supported live API and fixture interactions, written-specification differences from the visual board and deferred functionality.

## Approved supporting mobile extension

The user authorized Notifications, expanded Profile, Settings, Site Details, Asset Details and Offline / sync status after implementation of the original eight screens. These extend the protected workspace stack and existing tabs; they do not add backend permissions or lifecycle transitions.

### Notifications

Title and unread count → mock-state notice → All/Unread controls → chronological alert rows. Each row presents explicit Read/Unread text, organization-timezone timestamp, alert title/message, related job navigation and Mark read/Mark unread. Read changes are explicit, session-only and disabled during offline/error preview. A bounded FlatList supports pull-to-refresh. Loading/error states retain available rows; initial unavailable state offers Retry. Empty states distinguish no alerts from no unread alerts. Opening a related job uses the existing assignment-scoped detail loader.

### Profile and Settings

Profile prioritizes signed-in identity, technician details and workspace metadata, then Settings and Offline / sync status. Technician reads show loading, retry/unavailable and cached-error states while session identity remains visible. Switching is offered only when the existing session contains multiple memberships; this does not grant administrative access.

Settings provides the default notification list view (All/Unread) as an explicitly session-only, workspace-scoped preference. Selecting an option saves through the typed service; selection and feedback remain visible. Initial loading/error/unavailability use shared states, and offline/error preview disables writes with an explanation. Appearance stays fixed to approved light mode. Push delivery/preferences and OS permission controls are not represented as working settings. Workspace switching uses existing Organization Selection. Sign-out requires confirmation explaining loss of in-memory drafts, photo references, signatures, read states and preferences, with failure feedback.

### Site Details

Back/title/site name → customer and full address → site contact → operational access notes → equipment links → assigned associated work orders. Contacts and notes are fictional centralized data. Missing optional context is explicitly labeled. Asset and work-order rows open their existing workspace routes. Loading, initial error/retry, missing site and offline-unavailable states preserve Back; cached context remains visible with preview warnings. No new site editing, mapping, scheduling or contact-permission rules are introduced.

### Asset Details

Back/title/tag and equipment name → identification (manufacturer/model/serial) → site link → dated service summaries → assigned associated work orders. History is labeled limited technician-scoped sample history, not a complete audit trail or newly invented closed jobs. Empty history and missing identification/site context are explicit. Loading/error/retry, unavailable ID and cached/uncached offline behavior match Site Details. No asset editing or maintenance policy is inferred.

### Offline / sync status

Back/title → preview-only notice → simulated connection/read availability and Normal/Offline/Failure controls → actual session drafts → separate demo queue. Draft summaries show checklist answers, notes, temporary photos and signature drawings, link to the associated job, and remain visible from the local store even if read context is unavailable. Empty local drafts do not claim that uploads succeeded.

Sample queue rows show Pending/Failed text, safe error details, related job and explicitly named Simulate sending/Simulate retry. These actions are disabled outside Normal reads and remove only sample records. Reset sample queue restores the demo. Feedback explicitly states no upload or lifecycle mutation occurred. An empty demo queue never implies real synchronization. Loading/errors affect fetched queue/job context; local drafts and connection reset controls remain available. Actual network detection, durable operations, upload progress, conflicts and automatic retry require future integration.

All supporting screens retain the approved typography, chalk/graphite/orange palette, radius/spacing tokens and inset ownership. There are no new permission or lifecycle decisions in this extension.
