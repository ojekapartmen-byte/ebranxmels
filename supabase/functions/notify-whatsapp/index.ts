import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface NotifPayload {
  table: string;
  event: string;
  record: Record<string, unknown>;
  old_record?: Record<string, unknown>;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: NotifPayload = await req.json();
    console.log("Received payload:", JSON.stringify(payload));

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const evolutionBaseUrl = Deno.env.get("EVOLUTION_API_BASE_URL")!;
    const evolutionApiKey = Deno.env.get("EVOLUTION_API_KEY")!;
    const evolutionInstance = Deno.env.get("EVOLUTION_INSTANCE") || "default";

    const supabase = createClient(supabaseUrl, serviceKey);

    // Resolve recipient user IDs
    const recipientUserIds: string[] = [];

    if (payload.table === "tasks") {
      const record = payload.record;
      // Notify assignee
      if (record.assignee_user_id) {
        recipientUserIds.push(record.assignee_user_id as string);
      }
      // Also notify creator if different from assignee
      if (record.created_by && record.created_by !== record.assignee_user_id) {
        recipientUserIds.push(record.created_by as string);
      }
    } else if (payload.table === "task_comments") {
      const record = payload.record;
      const commentUserId = record.user_id as string;
      const taskId = record.task_id as string;

      // Get task to find assignee and creator
      const { data: task } = await supabase
        .from("tasks")
        .select("assignee_user_id, created_by")
        .eq("id", taskId)
        .single();

      if (task) {
        if (task.assignee_user_id && task.assignee_user_id !== commentUserId) {
          recipientUserIds.push(task.assignee_user_id);
        }
        if (task.created_by && task.created_by !== commentUserId && task.created_by !== task.assignee_user_id) {
          recipientUserIds.push(task.created_by);
        }
      }
    }

    // Fallback: if no specific recipients, notify all active WhatsApp channels
    if (recipientUserIds.length === 0) {
      console.log("No specific recipients found, falling back to all active channels.");
      const { data: allChannels } = await supabase
        .from("user_notification_channels")
        .select("user_id")
        .eq("channel", "whatsapp")
        .eq("is_active", true);
      if (allChannels) {
        for (const ch of allChannels) {
          recipientUserIds.push(ch.user_id);
        }
      }
    }

    if (recipientUserIds.length === 0) {
      console.log("No recipients found at all, skipping notification.");
      return new Response(JSON.stringify({ status: "no_recipients" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Resolve phone numbers
    const { data: channels } = await supabase
      .from("user_notification_channels")
      .select("user_id, whatsapp_number")
      .in("user_id", recipientUserIds)
      .eq("channel", "whatsapp")
      .eq("is_active", true);

    if (!channels || channels.length === 0) {
      console.log("No active WhatsApp channels found for recipients.");
      return new Response(JSON.stringify({ status: "no_channels" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Format message
    const message = formatMessage(payload);
    console.log("Formatted message:", message);

    // Send to each recipient
    const results = [];
    for (const ch of channels) {
      if (!ch.whatsapp_number) continue;

      const number = ch.whatsapp_number.replace(/\D/g, "");
      try {
      const baseUrl = evolutionBaseUrl.replace(/\/+$/, "");
      const res = await fetch(
          `${baseUrl}/message/sendText/${evolutionInstance}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: evolutionApiKey,
            },
            body: JSON.stringify({
              number,
              text: message,
            }),
          }
        );

        const resBody = await res.text();
        console.log(`Sent to ${number}: ${res.status} - ${resBody}`);
        results.push({ number, status: res.status, body: resBody });
      } catch (err) {
        console.error(`Failed to send to ${number}:`, err);
        results.push({ number, status: "error", error: String(err) });
      }
    }

    return new Response(JSON.stringify({ status: "sent", results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("notify-whatsapp error:", err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function formatMessage(payload: NotifPayload): string {
  const now = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });

  if (payload.table === "tasks") {
    const r = payload.record;
    const title = r.title || "Untitled";
    const priority = ((r.priority as string) || "medium").toUpperCase();
    const status = r.status || "todo";

    switch (payload.event) {
      case "task_created":
        return `📋 Task baru: [${priority}] ${title} (${status}) - ${now}`;
      case "task_updated": {
        const changes: string[] = [];
        const old = payload.old_record || {};
        if (old.status !== r.status) changes.push(`status: ${old.status} → ${r.status}`);
        if (old.priority !== r.priority) changes.push(`priority: ${old.priority} → ${r.priority}`);
        if (old.assignee !== r.assignee) changes.push(`assignee: ${r.assignee}`);
        if (old.title !== r.title) changes.push(`title: ${r.title}`);
        const detail = changes.length > 0 ? changes.join(", ") : "updated";
        return `✏️ Task diupdate: [${priority}] ${title} - ${detail} - ${now}`;
      }
      case "task_deleted":
        return `🗑️ Task dihapus: ${title} - ${now}`;
      default:
        return `📋 Task event: ${title} - ${now}`;
    }
  }

  if (payload.table === "task_comments") {
    const r = payload.record;
    const content = ((r.content as string) || "").slice(0, 80);
    return `💬 Komentar baru: "${content}" - ${now}`;
  }

  return `🔔 Notifikasi: ${payload.event} - ${now}`;
}
