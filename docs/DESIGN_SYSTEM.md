# FieldOps mobile design system

Status: initial visual foundation approved. Date: 11 October 2026. Foundation scaffolding is authorized; the six operational screens and session entry flow are authorized against the approved visual reference.

## Scope and authority

Product source: [FieldOps PRD v1.0](FieldOps_PRD.md). Screen behavior: [Screen specifications](SCREEN_SPECIFICATIONS.md).

The approved delivery direction is technician-first Expo / React Native / strict TypeScript for Android and iOS. The future dispatcher/manager console is a separate Next.js application using the same Express backend; it is outside this mobile design scope. Organizational roles are owner, manager, dispatcher, and technician. Their detailed permission matrix must be approved before backend implementation. Customer acknowledgement initially takes place on the technician's device.

This specification proposes presentation and interaction decisions. It does not establish missing business rules. Unresolved requirements are listed in the screen specification; mock services must not silently turn those proposals into product policy.

## Design principles

1. Put the next field action and its prerequisites ahead of summary statistics.
2. Present jobs as operational records: consistent rows, readable references, explicit status, clear due dates.
3. Keep work visible while connectivity changes. Distinguish local persistence from server acceptance.
4. Use borders, spacing, alignment, and typography for hierarchy. Avoid decorative gradients, hero charts, repeated floating cards, and ornamental shadows.
5. Keep the same vocabulary and components across all six screens.

The visual signature is chalk surfaces, graphite structure, condensed section titles, ruled information groups, and restrained orange actions. It should feel precise rather than distressed or themed: no hazard stripes, faux metal textures, or decorative industrial imagery.

## Typography

Use IBM Plex Sans Condensed semibold for short screen/section headings; IBM Plex Sans regular, medium, and semibold for operational content, controls, dates, and instructions. Use system fallbacks during font loading without blocking access to work.

Barlow Condensed was considered. Plex Condensed is preferred because it matches the PRD and pairs consistently with the body family. Condensed text must not be used for long instructions, addresses, or dense metadata. No Inter, Geist, Poppins, or Plus Jakarta Sans.

| Token       | Size / line height | Weight / family        | Use                           |
| ----------- | ------------------ | ---------------------- | ----------------------------- |
| title       | 24 / 30            | Semibold condensed     | Screen title                  |
| section     | 20 / 26            | Semibold condensed     | Work sections                 |
| recordTitle | 17 / 24            | Semibold sans          | Job/task title                |
| body        | 16 / 24            | Regular sans           | Instructions, notes, values   |
| control     | 16 / 22            | Medium sans            | Buttons, inputs, tabs         |
| metadata    | 14 / 20            | Regular or medium sans | Due dates, references, status |
| label       | 12 / 16            | Medium sans            | Short ancillary labels only   |

Sizes are logical units and a baseline, not fixed heights. Respect Dynamic Type/font scaling. Prefer sentence case; uppercase only short optional section labels. Do not letter-space body text. Use tabular numerals where supported for aligned times/counts. Critical information never relies on the smallest label token.

IBM Plex is distributed under the Open Font License; verify the selected font files and preserve license notices before shipping. Reference: [IBM Plex source and license](https://github.com/IBM/plex/).

## Color and semantic hierarchy

Light appearance is the approved initial theme. Dark mode is not defined here.

| Token         | Value     | Intended use                                      |
| ------------- | --------- | ------------------------------------------------- |
| background    | `#F5F3ED` | Chalk screen background                           |
| surface       | `#FFFFFF` | Inputs, capture canvas, selected working surfaces |
| ink           | `#20272B` | Main text, structural headers                     |
| inkSecondary  | `#56616A` | Supporting text                                   |
| border        | `#CDD2D4` | Non-interactive separators                        |
| controlBorder | `#78838A` | Input/control boundaries                          |
| accent        | `#C94B16` | Main action, selected emphasis                    |
| accentPressed | `#A83C10` | Pressed main action                               |
| active        | `#245B82` | In-progress information                           |
| success       | `#216447` | Confirmed success                                 |
| warning       | `#855600` | Attention, pending sync                           |
| danger        | `#A52E36` | Errors, overdue emphasis, destructive intent      |
| focus         | `#245B82` | Visible keyboard/switch focus                     |

White text is proposed on accent/ink buttons; validate all actual foreground/background pairs before approval. Target WCAG AA: 4.5:1 for normal text, 3:1 for large text and meaningful control boundaries. The pale separator token is not an input boundary.

Statuses use text plus a consistent icon or marker. Color is supplementary:

| Lifecycle          | Treatment                                        |
| ------------------ | ------------------------------------------------ |
| Draft              | Neutral; visible only if access permits          |
| Assigned           | Neutral, explicit acceptance action when allowed |
| Accepted           | Active                                           |
| En route           | Active                                           |
| On site            | Active, stronger textual emphasis                |
| Work completed     | Neutral/active; acknowledgement remains visible  |
| Customer confirmed | Success                                          |
| Closed             | Neutral, final state label                       |

Priority names and ordering are not defined by the PRD. Display contract-provided labels; do not invent a priority enum. Due date, priority, lifecycle, and synchronization are separate concepts with separate labels. An overdue label must not imply an SLA breach until SLA rules are approved.

## Geometry and density

- Spacing tokens: 4, 8, 12, 16, 24, 32.
- Standard screen gutters: 16; increase to 24 on wider devices if space permits.
- Rows: 12–16 vertical padding, natural height; dividers align with text content.
- Section separation: 24; within-section label/value separation: 4–8.
- Corners: 8 for controls and notices; 12 for larger containers, media and dialogs/sheets; 4 for compact rectangular status labels. Use the shared `radii` tokens. Status labels use small rectangular treatments rather than pervasive pills.
- Borders: one logical unit. Elevation only when necessary to distinguish an overlapping sheet or native modal.
- Minimum target: 44 × 44 logical units; prefer 48 for frequent field controls. Visible icons can be 20–24 inside these targets.
- Narrow phones use one column. Wide phones/tablets may align metadata in two columns, while retaining one clear reading order. No fixed row heights or essential horizontal scrolling.

Dense means economical whitespace, not small text or crowded touch targets. Long job titles and addresses wrap. Lists may abbreviate with a detail destination; detail screens expose full content.

## Navigation and shells

Proposed mobile tabs: Today, Work Orders, Notifications, Profile. Only the first two are specified here. Job detail and execution screens use a stack above the tab shell; hide tabs during capture and signature tasks. A stack header contains Back, screen title, and an optional meaningful action.

The Today header shows active organization, technician context, and date. Organization switching belongs to the shared shell, not each job form. Work-order reference remains visible on execution screens so users can verify the current job.

Bottom action areas respect safe areas and remain outside scrolling content. Provide content inset so the last field is reachable. When the keyboard opens, keep the focused input visible; avoid a footer obscuring form fields. Android hardware Back, iOS navigation Back, and gestures have equivalent preservation behavior. Camera/signature exits offer explicit controls, not gestures alone.

## Reusable component vocabulary

| Component                                    | Contract and behavior                                                                                     |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| ScreenShell / ExecutionShell                 | Safe areas, header, scroll/list slot, banner slot, action area                                            |
| JobRow                                       | Reference, title, site, due value, lifecycle, priority, optional sync text; one primary navigation target |
| StatusLabel / PriorityLabel / DueLabel       | Semantic label and icon; no business rules embedded                                                       |
| SyncBanner / SyncIndicator                   | Connectivity, local pending work, last successful sync, issue navigation                                  |
| SectionHeader / MetadataRow                  | Stable alignment and labels; optional section action                                                      |
| PrimaryButton / SecondaryButton / TextAction | Idle, pressed, focused, disabled, submitting; stable label and accessible name                            |
| FormField / NoteField                        | Label, value, help, validation error; no placeholder-only labeling                                        |
| FilterSheet / FilterSummary                  | Draft selection, Apply, Reset; active filter count and clear action                                       |
| ChecklistRow                                 | Requirement, response control, saved state, validation; input type supplied by contract                   |
| EvidenceTile / UploadStatus                  | Before/after label, thumbnail, local/upload state, retry/review action                                    |
| CompletionRequirementRow                     | Requirement outcome and direct link to fix it                                                             |
| ActivityRow                                  | Actor, user/system source, event, timestamp; pending local events identified separately                   |
| StatePanel / InlineError                     | Actionable loading/empty/error/access states at relevant scope                                            |
| ConfirmDialog                                | Consequence, explicit action, cancel; reserved for consequential intent                                   |

Components receive data and callbacks. Feature hooks coordinate typed services and persistence. Fixtures belong in mock services, never inside screen components. Use small composable sections rather than a universal configurable screen component.

## Feedback, forms, and accessibility

- One visually dominant action per action area. Use explicit verbs: “Accept job”, “Save photo”, “Mark work completed”.
- Use inline validation beside fields and a summary linking to incomplete requirements when submission is blocked. Preserve entered data on failure.
- Disable duplicate submission while a command is being saved; announce success only after the relevant local or server commit.
- Use persistent inline feedback for important errors and pending sync. Toasts may supplement it but cannot carry the only failure explanation.
- Label icon buttons, expose selected/checked/busy states, and maintain logical screen-reader order. Announce meaningful saves/errors without repeatedly announcing background progress.
- Give errors icon/text treatment; respect reduced motion. Transitions are brief functional changes without celebratory animation.
- Signature and camera surfaces need accessible instructions and explicit controls. If a customer cannot draw a signature, do not invent a waiver; an approved alternative acknowledgement policy is required.
- Request camera permission when entering capture. Denial includes explanation, settings access where available, and Back. Do not request GPS/location permission for this scope.

## Loading and connectivity model

Initial loading uses structural placeholders for rows/sections plus an accessible loading label. Refresh retains usable data and indicates refresh locally. Never replace the whole screen with a spinner during a minor background operation.

| Condition             | Required presentation                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------- |
| Online, fresh         | No persistent connectivity banner necessary                                                    |
| Offline, cached       | “Offline · showing saved data” with freshness information                                      |
| Offline, uncached     | “This job is not available offline”; Retry when connected and Back                             |
| Local changes pending | “Saved on device · pending sync” with queue access                                             |
| Upload running        | Per-file progress; job remains available                                                       |
| Sync failure          | Persistent issue label, reason where safe, Retry or Review issue                               |
| Permission changed    | Explain loss of access, stop new mutations, preserve pending data according to approved policy |

Every editable screen needs an offline save contract. Do not advertise “Saved on device” until durable storage succeeds. A disk-full/write failure must retain the current working view and explain that it has not been safely saved.

Advanced synchronization/conflict resolution will be incremental. Until a phase supports replay for a particular action, disclose “Offline saving is not available for this action yet” and retain safe drafts; never imply that a mock transport has synchronized production data. Final MVP acceptance still requires the PRD's offline completion workflow.

## Review criteria

Review the six flows on a narrow Android phone and an iPhone, including enlarged text, screen reader, denied camera permission, long content, offline cached/uncached states, failed saves, and interrupted execution. Confirm color contrast in rendered controls and font licensing before production. No dependency installation, screen scaffolding, or UI coding is part of this specification deliverable.
