
-- Fix task trigger to use net.http_post with correct signature
CREATE OR REPLACE FUNCTION public.notify_whatsapp_task()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  payload jsonb;
  event_type text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    event_type := 'task_created';
    payload := jsonb_build_object(
      'table', 'tasks',
      'event', event_type,
      'record', row_to_json(NEW)::jsonb
    );
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.title = OLD.title AND NEW.description = OLD.description
       AND NEW.status = OLD.status AND NEW.priority = OLD.priority
       AND NEW.assignee = OLD.assignee AND NEW.assignee_user_id IS NOT DISTINCT FROM OLD.assignee_user_id
       AND NEW.category = OLD.category AND NEW.due_date IS NOT DISTINCT FROM OLD.due_date
       AND NEW.tags IS NOT DISTINCT FROM OLD.tags
    THEN
      RETURN NEW;
    END IF;
    event_type := 'task_updated';
    payload := jsonb_build_object(
      'table', 'tasks',
      'event', event_type,
      'record', row_to_json(NEW)::jsonb,
      'old_record', row_to_json(OLD)::jsonb
    );
  ELSIF TG_OP = 'DELETE' THEN
    event_type := 'task_deleted';
    payload := jsonb_build_object(
      'table', 'tasks',
      'event', event_type,
      'record', row_to_json(OLD)::jsonb
    );
  END IF;

  PERFORM net.http_post(
    url := 'https://phvwbnmpfsernqdckcav.supabase.co/functions/v1/notify-whatsapp',
    body := payload,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBodndibm1wZnNlcm5xZGNrY2F2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI5OTMzOTIsImV4cCI6MjA4ODU2OTM5Mn0.yWpxvagF2mBFitvZGrrtdF24yM6Wpjzv6VykIyX2zCE'
    )
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

-- Fix comment trigger to use net.http_post with correct signature
CREATE OR REPLACE FUNCTION public.notify_whatsapp_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  payload jsonb;
BEGIN
  payload := jsonb_build_object(
    'table', 'task_comments',
    'event', 'comment_created',
    'record', row_to_json(NEW)::jsonb
  );

  PERFORM net.http_post(
    url := 'https://phvwbnmpfsernqdckcav.supabase.co/functions/v1/notify-whatsapp',
    body := payload,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBodndibm1wZnNlcm5xZGNrY2F2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI5OTMzOTIsImV4cCI6MjA4ODU2OTM5Mn0.yWpxvagF2mBFitvZGrrtdF24yM6Wpjzv6VykIyX2zCE'
    )
  );

  RETURN NEW;
END;
$$;
