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

    const { categories, reportTitle, prompt } = await req.json();

    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    if (!supabaseKey) throw new Error("Supabase anon key not configured");

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader || "" } },
    });

    // Fetch tasks filtered by categories
    let query = supabase
      .from("tasks")
      .select("title, status, priority, category, assignee, due_date, tags")
      .order("created_at", { ascending: false })
      .limit(50);

    if (categories && categories.length > 0) {
      query = query.in("category", categories);
    }

    const { data: tasks } = await query;

    const taskContext = (tasks || [])
      .map((t: any) => `- [${t.status}] "${t.title}" (${t.category}, ${t.priority}, assigned: ${t.assignee}, due: ${t.due_date || "N/A"})`)
      .join("\n");

    const systemPrompt = `You are a report slide generator for a project management dashboard. Given a list of tasks, generate presentation slides in a structured format.

The report title is: "${reportTitle || "Progress Report"}"
Selected categories: ${(categories || []).join(", ")}

Current tasks:
${taskContext || "No tasks found."}

${prompt ? `\nCustom Instructions: ${prompt}\n` : ""}

Generate 5-7 slides for a professional progress report presentation. Include:
1. A title slide
2. Task summary slides showing current tasks and their status
3. Category breakdown with statistics
4. Key metrics (total, completed, in-progress, overdue counts)
5. A timeline or next steps slide

${prompt ? "IMPORTANT: Follow the custom instructions above when structuring the report. Adapt the content, length, focus, and metrics according to the specific requirements provided." : ""}

Use the generate_slides tool to return structured slide data.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Generate a presentation report for the ${(categories || []).join(" and ")} tasks. Title: "${reportTitle}"${prompt ? `. Custom instructions: ${prompt}` : ""}` },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "generate_slides",
              description: "Generate structured slide data for a presentation report",
              parameters: {
                type: "object",
                properties: {
                  slides: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: {
                          type: "string",
                          enum: ["title", "task-summary", "category-stats", "timeline", "metrics"],
                        },
                        title: { type: "string" },
                        bullets: {
                          type: "array",
                          items: { type: "string" },
                          description: "Bullet points or timeline steps",
                        },
                        stats: {
                          type: "object",
                          additionalProperties: { type: "number" },
                          description: "Key-value stats for metrics or category breakdowns",
                        },
                      },
                      required: ["type", "title"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["slides"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "generate_slides" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI generation failed");
    }

    const result = await response.json();
    const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall) {
      throw new Error("No structured output received from AI");
    }

    const slidesData = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(slidesData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-report error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
