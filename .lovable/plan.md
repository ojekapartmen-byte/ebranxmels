

# Report Creator with Presentation Slides

## Overview
Add a **Report Creator** page (`/reports/create`) with two modes: **Manual** and **AI-generated**. Reports are rendered as presentation-style slides (1920x1080 scaled) showing task progress. Default categories are Web Development and SEO.

## Architecture

```text
ReportsPage ──► "Create Report" button ──► /reports/create
                                              │
                                    ┌─────────┴─────────┐
                                    │  Mode Selection    │
                                    │  Manual  |  AI     │
                                    └─────────┬─────────┘
                                              │
                                    ┌─────────▼─────────┐
                                    │  SlideEditor       │
                                    │  - Sidebar thumbs  │
                                    │  - Scaled canvas   │
                                    │  - Add/edit slides │
                                    └─────────┬─────────┘
                                              │
                                    Save to Supabase reports table
```

## New Files

### 1. `src/pages/ReportCreatorPage.tsx`
- **Mode selector**: Two tabs -- "Manual" and "AI Generate"
- **Category picker**: Checkboxes for design, development, security, seo (default: development + seo checked)
- **Manual mode**: Start with a blank title slide, add slides manually with predefined layouts (Title, Task Summary, Category Breakdown, Timeline, Metrics)
- **AI mode**: Button "Generate Report" calls a new edge function that fetches tasks by selected categories and returns structured slide content (title, bullet points, stats) via tool calling. Slides auto-populate.
- **Slide editor canvas**: Each slide renders at 1920x1080, scaled to fit the viewport. Left sidebar shows thumbnails. Click to select and edit.
- **Save**: Saves report title + summary to Supabase `reports` table, and stores slide content in a new `report_slides` table.

### 2. `src/components/reports/SlideCanvas.tsx`
- Renders a single slide at 1920x1080 with `transform: scale()` to fit container
- Slide types: `title`, `task-summary`, `category-stats`, `timeline`, `metrics`
- Each type has a template layout with category-colored accents

### 3. `src/components/reports/SlideThumbList.tsx`
- Vertical list of slide thumbnails (miniature scaled versions)
- Click to navigate, drag to reorder

### 4. `src/components/reports/SlideTemplates.tsx`
- Template components for each slide type, rendering task data into presentation format
- Title slide: Report name, date, categories covered
- Task Summary: Table/list of tasks with status badges
- Category Stats: Progress bars/charts per category
- Metrics: Completion %, overdue count, priority distribution

### 5. `supabase/functions/generate-report/index.ts`
- New edge function that:
  1. Fetches tasks filtered by selected categories from Supabase
  2. Calls Lovable AI with tool calling to get structured slide content
  3. Returns an array of slide objects `{ type, title, content, bullets, stats }`
- Uses `tool_choice` to enforce structured JSON output

## Database Changes

**New table: `report_slides`**
```sql
CREATE TABLE report_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid REFERENCES reports(id) ON DELETE CASCADE NOT NULL,
  slide_index integer NOT NULL,
  slide_type text NOT NULL DEFAULT 'content',
  title text NOT NULL DEFAULT '',
  content jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE report_slides ENABLE ROW LEVEL SECURITY;

-- Same RLS as reports: admins write, all authenticated read
CREATE POLICY "Admins can manage slides" ON report_slides FOR ALL
  TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

CREATE POLICY "Authenticated can view slides" ON report_slides FOR SELECT
  TO authenticated USING (true);
```

## Routing Changes
- Add `/reports/create` route in `App.tsx`
- Add "Create Report" button on `ReportsPage.tsx` (admin only)
- Add sidebar sub-item or keep navigation through the Reports page button

## Key Implementation Details

- **Slide scaling**: Fixed 1920x1080 canvas, scaled with `transform: scale(Math.min(containerW/1920, containerH/1080))`, centered with absolute positioning
- **AI generation**: The edge function uses tool calling to return `{ slides: [{ type, title, bullets, stats }] }` -- no free-form JSON parsing needed
- **Default categories**: When opening the creator, "development" and "seo" are pre-selected
- **Presentation view**: A "Present" button enters fullscreen mode with arrow key navigation between slides
- **Mobile friendly**: On small screens, hide the thumbnail sidebar and show slide navigation arrows instead

