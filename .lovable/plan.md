
# Add Custom Prompt to AI Report Generation

## Overview
Enhance the AI Report Generator to accept custom instructions, allowing you to guide the AI on how the report should be structured (e.g., "focus only on overdue tasks" or "create exactly 3 slides summarizing SEO progress").

## Changes

1. **Frontend Update (`src/pages/ReportCreatorPage.tsx`)**:
   - Add a `Textarea` input field in the "AI Generate" tab for custom prompts.
   - Add state `aiPrompt` to capture the user's input.
   - Update the `generateWithAI` function to pass this `prompt` along with `categories` and `reportTitle` to the backend edge function.
   - Import the `Textarea` component from the UI library.

2. **Backend Update (`supabase/functions/generate-report/index.ts`)**:
   - Extract the `prompt` from the incoming request JSON.
   - Inject the custom `prompt` into the `systemPrompt` passed to the AI model. 
   - Instruct the AI to explicitly follow the user's specific instructions when generating the slide content, adapting the length, focus, and metrics to their exact needs.
