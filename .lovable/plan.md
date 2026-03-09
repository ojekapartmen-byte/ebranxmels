

## Plan: Click Report to Edit in Slide Editor

### What to build
Enable clicking a report from the reports list to open it in the slide editor (ReportCreatorPage) with all its slides loaded from the database for real-time editing. Saving will update the existing report instead of creating a new one.

### Changes

**1. Add route `/reports/edit/:id`** in `src/App.tsx`
- Points to the same `ReportCreatorPage` component

**2. Update `ReportCreatorPage`** to support edit mode
- Accept optional `id` param via `useParams()`
- On mount, if `id` exists, fetch the report metadata + slides from `report_slides` table
- Populate `reportTitle`, `selectedCategories`, and `slides` state from DB data
- Convert DB `content` JSON (bullets/stats) back into `SlideData` objects
- Update `saveReport()`: if editing, use `.update()` on `reports` + delete old slides and re-insert (simpler than diffing)
- Show loading state while fetching

**3. Update `ReportsPage`** report list
- Make report title/row clickable → navigate to `/reports/edit/${report.id}`
- The Eye button also navigates to the editor
- Keep the pencil icon for the metadata-only edit dialog

**4. Add `useReportSlides` hook** (or inline query)
- Fetch slides for a given report ID from `report_slides` table, ordered by `slide_index`

### Files to edit
- `src/App.tsx` — add `/reports/edit/:id` route
- `src/pages/ReportCreatorPage.tsx` — load existing report, update save logic
- `src/pages/ReportsPage.tsx` — make rows clickable to navigate to editor

