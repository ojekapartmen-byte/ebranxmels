
## Plan: Add Media Upload/Attach to Comments

### Current State
- `task_comments` table has `content` (text) and no media columns
- Storage bucket `task-files` already exists and is **public** — perfect for comment attachments
- `useAddComment` only accepts `{ taskId, content }` — no file support
- Composer UI is text-only

### What needs to change

**1. Database migration** — add `attachments` column to `task_comments`:
```sql
ALTER TABLE task_comments 
ADD COLUMN attachments jsonb NOT NULL DEFAULT '[]'::jsonb;
```
Each attachment: `{ name, url, type, size }`

**2. Storage** — use existing `task-files` bucket. Add RLS policy on `storage.objects` to allow authenticated users to upload into a `comment-attachments/` prefix folder.

**3. `useTaskComments.ts`** — update:
- `TaskComment` interface: add `attachments: { name, url, type, size }[]`
- `useAddComment` mutationFn: accept `attachments?` array, include in insert
- Map `attachments` from DB in query results
- Add `useUploadCommentFile()` hook: uploads file to `task-files/comment-attachments/{userId}/{uuid}-{filename}`, returns public URL

**4. `TaskDetailDialog.tsx`** — update composer area:
- Add hidden `<input type="file" accept="image/*,video/*,.pdf,.doc,.docx" multiple />`
- Paperclip button (icon) to trigger file picker
- Preview strip above the textarea showing selected files:
  - Image files → thumbnail
  - Other files → filename chip with × remove button
  - Upload progress indicator (per file)
- `handleSend`: upload all selected files first → get URLs → insert comment with content + attachments
- Render attachments in comment bubbles:
  - Images → inline thumbnail (click to open full)
  - Other files → download link chip

### UX Flow
```text
Composer area:
[ 📎 ] [ Textarea: "Write a comment…"  ] [ ➤ Send ]

After clicking 📎:
  File picker opens → user selects file(s)
  Preview strip appears above textarea:
    [🖼 image.png ×] [📄 doc.pdf ×]

On Send:
  1. Upload each file to task-files/comment-attachments/
  2. Insert comment row with content + attachments JSON
  3. Clear draft + previews

In comment bubble:
  Images → rendered as small thumbnail
  Files → download chip link
```

### Files to change
- **MIGRATION**: Add `attachments jsonb DEFAULT '[]'` to `task_comments`
- **MIGRATION**: Storage RLS policy for `comment-attachments/` uploads
- **EDIT** `src/hooks/useTaskComments.ts` — add attachment types, upload hook, update mutationFn
- **EDIT** `src/components/dashboard/TaskDetailDialog.tsx` — file picker, preview strip, attachment rendering in bubbles
