
## Plan: Add Comment Section on Kanban Task Cards

### Current State
- `task_comments` table already exists in Supabase with correct RLS (all authenticated users can view/insert; users can delete own, admins can delete any)
- No `useTaskComments.ts` hook exists yet — needs to be created
- No `TaskDetailDialog.tsx` exists yet — needs to be created
- `TaskCard.tsx` has no click handler to open a detail view
- `KanbanPage.tsx` has no state for viewing a task

### What will be built

**1. `src/hooks/useTaskComments.ts`** (new file)
- `useTaskComments(taskId)` — React Query fetch of comments joined with profile `full_name`
- `useAddComment()` — mutation to insert a new comment
- `useDeleteComment()` — mutation to delete a comment (own or admin)

**2. `src/components/dashboard/TaskDetailDialog.tsx`** (new file)
A slide-out Sheet (or Dialog) showing:
- Task cover image, title, category badge, priority, status, due date, description
- Attachments list (downloadable links)
- External link
- Comment section at the bottom:
  - Scrollable list of comments with author name, timestamp, and delete button (own comments or admin)
  - Textarea + Send button at the bottom (Ctrl+Enter shortcut)
  - Identifies admin vs client with a small role badge per message

**3. `src/components/dashboard/TaskCard.tsx`** (edit)
- Add `onView?: (task: Task) => void` prop
- Make the card body clickable (except edit/delete buttons) to call `onView`
- Show a comment count badge at the bottom (MessageSquare icon)

**4. `src/components/dashboard/KanbanColumn.tsx`** (edit)
- Pass `onViewTask` prop down to `TaskCard`

**5. `src/pages/KanbanPage.tsx`** (edit)
- Add `viewingTask` state
- Pass `onViewTask={setViewingTask}` to `KanbanColumn`
- Render `<TaskDetailDialog>` with the selected task

### Database
No migration needed — `task_comments` table already exists with correct schema and RLS policies.

### UX Flow
```text
User clicks task card body
  → TaskDetailDialog opens (Sheet sliding from right)
    → Shows task details + full comment thread
    → Admin/Client can type & submit comments
    → Own comments show a delete (trash) icon
    → Admin sees delete icon on all comments
```

### Files to create/edit
- CREATE `src/hooks/useTaskComments.ts`
- CREATE `src/components/dashboard/TaskDetailDialog.tsx`
- EDIT `src/components/dashboard/TaskCard.tsx`
- EDIT `src/components/dashboard/KanbanColumn.tsx`
- EDIT `src/pages/KanbanPage.tsx`
