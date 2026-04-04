# Redesign `/schedule` (inspired by provided mock)

## Summary
Redesign the Schedule page UI to match the uploaded reference’s feel (week strip selector, soft gradient header area, highlighted selected date, agenda-style task list), while keeping the existing data model and admin edit/delete behavior.

## Current State Analysis (Repo Grounding)
- Routing: `/schedule` renders `SchedulePage` inside `DashboardLayout` via React Router in [App.tsx](file:///Users/febriromadon/ebranxmels/src/App.tsx).
- Layout chrome: `DashboardLayout` provides a sticky top header, sidebar, and mobile bottom nav; `SchedulePage` renders inside `<main>` padding ([DashboardLayout.tsx](file:///Users/febriromadon/ebranxmels/src/components/dashboard/DashboardLayout.tsx)).
- Data model: Schedule is task-based; tasks come from Supabase `tasks` table with `due_date` stored as a `DATE` and mapped to `Task.dueDate` (string) in [useTasks.ts](file:///Users/febriromadon/ebranxmels/src/hooks/useTasks.ts).
- Current UI: [SchedulePage.tsx](file:///Users/febriromadon/ebranxmels/src/pages/SchedulePage.tsx) groups tasks by `dueDate` and renders a vertical grouped list with small category dots and admin-only edit/delete actions.

## Proposed Changes

### 1) Redesign Schedule UI (primary)
**File:** [SchedulePage.tsx](file:///Users/febriromadon/ebranxmels/src/pages/SchedulePage.tsx)

- Replace the “grouped by due date” timeline with a mobile-inspired agenda layout:
  - **Top block:** page title + short subtitle (keep existing copy or slightly refine).
  - **Week strip selector (like the mock):**
    - Maintain `selectedDate: Date` state initialized to today.
    - Compute `weekStart` with `date-fns` (`startOfWeek(selectedDate, { weekStartsOn: 0 })`) and render 7 “day pills”.
    - Add left/right chevrons to shift the week by ±7 days.
    - Display the current month/year label derived from `selectedDate`.
    - Show a small “Today” indicator and a one-click action to jump back to today when the selected date is not today.
  - **Highlight banner card (inspired by “Flights …” card):**
    - Compute the next upcoming task (nearest `dueDate` on/after today) and render a compact banner card.
    - Keep it purely informational (no new data fields); optionally allow admin to click to open edit for that task.
  - **Agenda section:**
    - Heading formatted like “Mon, July 21” using `date-fns/format(selectedDate, ...)`.
    - Render tasks **due on the selected day**.
    - Optionally show a separate “No Due Date” section for tasks without `dueDate` (either at bottom or behind a simple toggle).
  - **Agenda task rows:**
    - Use the mock-inspired card: rounded container, subtle border/shadow, left color accent tied to category (reuse existing `bg-category-*` classes).
    - Show title + small metadata row (category/status/priority).
    - Keep admin edit/delete actions (existing behavior) as icon buttons on the right.
    - Keep animations subtle (optional `framer-motion` for list transitions) without over-animating.

### 2) Optional extraction into small components (only if SchedulePage gets too large)
**Files (new, optional):**
- `src/components/schedule/WeekStrip.tsx`
- `src/components/schedule/AgendaTaskRow.tsx`

If added, these remain presentational components and accept explicit props (no extra global state), keeping the schedule logic in `SchedulePage.tsx`.

## Assumptions & Decisions (Locked)
- Keep the existing dashboard shell (sidebar + top header); redesign only the Schedule page content.
- Use a week-strip calendar selector with week navigation and date selection.
- Default agenda shows tasks due on the selected date (instead of all dates grouped).
- No schema changes: tasks remain date-only (`due_date`), so the mock’s time slots are not implemented.
- No new task interactions beyond what exists today: keep edit/delete; do not add drag/drop or time scheduling.

## Acceptance Criteria
- `/schedule` shows a week strip with selectable days; changing selection updates the agenda list.
- Week navigation updates the visible 7-day strip without breaking selection.
- Tasks in the agenda match the selected date by comparing to `Task.dueDate` (string `YYYY-MM-DD`).
- Admin edit/delete still work as before (TaskFormDialog + delete confirmation).
- Empty states are clear for “no tasks for selected day”.
- Page looks good at mobile widths and desktop widths within `DashboardLayout`.

## Verification Steps
- Run unit tests: `npm test`.
- Manual UI check in dev server:
  - Navigate to `/schedule`.
  - Change week left/right; select multiple dates.
  - Confirm task filtering matches selected date.
  - Verify admin edit/delete flows still succeed.
  - Check responsive layout (mobile + desktop widths).

