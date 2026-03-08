import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;

    // Get user context from database
    let taskContext = "";
    if (authHeader) {
      const supabase = createClient(supabaseUrl, supabaseKey, {
        global: { headers: { Authorization: authHeader } },
      });

      const { data: tasks } = await supabase
        .from("tasks")
        .select("title, status, priority, category, assignee, due_date")
        .order("created_at", { ascending: false })
        .limit(20);

      const { data: reports } = await supabase
        .from("reports")
        .select("title, category, status, summary")
        .order("created_at", { ascending: false })
        .limit(10);

      if (tasks?.length) {
        taskContext += `\n\nCurrent tasks in the system:\n${tasks
          .map((t) => `- [${t.status}] "${t.title}" (${t.category}, ${t.priority} priority, assigned to ${t.assignee}, due ${t.due_date || "no date"})`)
          .join("\n")}`;
      }

      if (reports?.length) {
        taskContext += `\n\nRecent reports:\n${reports
          .map((r) => `- "${r.title}" (${r.category}, ${r.status}) - ${r.summary || "no summary"}`)
          .join("\n")}`;
      }
    }

    const { messages } = await req.json();

    const systemPrompt = `You are an AI assistant for a project management dashboard called DimensiKesembilan. You help users manage tasks across 4 categories: Web Design, Development, Security, and SEO.

You can help with:
- Reviewing and summarizing current tasks and their statuses
- Providing recommendations on task prioritization
- Generating insights from reports
- Answering questions about project progress
- Suggesting next steps based on current workload
- Analyzing security findings, SEO metrics, and design reviews

Be concise, professional, and actionable in your responses. Use markdown formatting when helpful.${taskContext}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds in your Lovable workspace settings." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
