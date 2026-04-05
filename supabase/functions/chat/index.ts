import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const tools = [
  {
    type: "function",
    function: {
      name: "create_task",
      description: "Create a new task in the project management system. Use this when the user asks to create, add, or make a new task.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "The task title" },
          description: { type: "string", description: "Task description (optional)" },
          category: { type: "string", enum: ["design", "development", "security", "seo"], description: "Task category" },
          priority: { type: "string", enum: ["low", "medium", "high", "urgent"], description: "Task priority, default medium" },
          assignee: { type: "string", description: "Person assigned to the task (optional)" },
          due_date: { type: "string", description: "Due date in YYYY-MM-DD format (optional)" },
          status: { type: "string", enum: ["todo", "in-progress", "review", "done"], description: "Task status, default todo" },
        },
        required: ["title", "category"],
      },
    },
  },
];

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    let taskContext = "";
    let userId: string | null = null;

    if (authHeader) {
      const supabase = createClient(supabaseUrl, supabaseKey, {
        global: { headers: { Authorization: authHeader } },
      });

      const { data: { user } } = await supabase.auth.getUser();
      userId = user?.id ?? null;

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

IMPORTANT: Always respond in the same language the user uses. If the user writes in Bahasa Indonesia, reply in Bahasa Indonesia. If the user writes in English, reply in English.

You can help with:
- Creating new tasks using the create_task tool
- Reviewing and summarizing current tasks and their statuses
- Providing recommendations on task prioritization
- Generating insights from reports
- Answering questions about project progress
- Suggesting next steps based on current workload
- Analyzing security findings, SEO metrics, and design reviews

When users ask to create a task, ALWAYS use the create_task tool. Extract the details from their message. If they don't specify a category, infer the most likely one. Default priority is "medium" and default status is "todo".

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
        tools,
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

    // We need to intercept the stream to detect tool calls
    // Read the full stream, check for tool calls, execute them, then return
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let fullContent = "";
    let toolCalls: any[] = [];
    let currentToolCall: any = null;

    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
        let line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);
        if (line.endsWith("\r")) line = line.slice(0, -1);
        if (!line.startsWith("data: ")) continue;
        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") continue;

        try {
          const parsed = JSON.parse(jsonStr);
          const delta = parsed.choices?.[0]?.delta;
          if (delta?.content) fullContent += delta.content;
          if (delta?.tool_calls) {
            for (const tc of delta.tool_calls) {
              if (tc.id) {
                currentToolCall = { id: tc.id, name: tc.function?.name || "", arguments: tc.function?.arguments || "" };
                toolCalls.push(currentToolCall);
              } else if (currentToolCall) {
                if (tc.function?.arguments) currentToolCall.arguments += tc.function.arguments;
                if (tc.function?.name) currentToolCall.name += tc.function.name;
              }
            }
          }
        } catch { /* skip */ }
      }
    }

    // If there are tool calls, execute them
    if (toolCalls.length > 0) {
      const adminSupabase = createClient(supabaseUrl, serviceRoleKey);
      const toolResults: string[] = [];

      for (const tc of toolCalls) {
        if (tc.name === "create_task") {
          try {
            const args = JSON.parse(tc.arguments);
            const taskData: any = {
              title: args.title,
              category: args.category || "development",
              priority: args.priority || "medium",
              status: args.status || "todo",
              description: args.description || "",
              assignee: args.assignee || "Admin",
              created_by: userId,
            };
            if (args.due_date) taskData.due_date = args.due_date;

            const { data, error } = await adminSupabase.from("tasks").insert(taskData).select().single();
            if (error) {
              toolResults.push(`❌ Failed to create task: ${error.message}`);
            } else {
              toolResults.push(`✅ Task created: **"${data.title}"** (${data.category}, ${data.priority} priority, status: ${data.status})`);
            }
          } catch (e) {
            toolResults.push(`❌ Error creating task: ${e instanceof Error ? e.message : "Unknown error"}`);
          }
        }
      }

      // Now call AI again with the tool results to get a natural response
      const followUpMessages = [
        { role: "system", content: systemPrompt },
        ...messages,
        { role: "assistant", content: null, tool_calls: toolCalls.map(tc => ({ id: tc.id, type: "function", function: { name: tc.name, arguments: tc.arguments } })) },
        ...toolCalls.map(tc => ({ role: "tool", tool_call_id: tc.id, content: toolResults.join("\n") })),
      ];

      const followUpResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: followUpMessages,
          stream: true,
        }),
      });

      if (followUpResponse.ok) {
        return new Response(followUpResponse.body, {
          headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
        });
      }

      // Fallback: return tool results directly
      const fallbackContent = toolResults.join("\n\n") + (fullContent ? "\n\n" + fullContent : "");
      const sseData = `data: ${JSON.stringify({ choices: [{ delta: { content: fallbackContent } }] })}\n\ndata: [DONE]\n\n`;
      return new Response(sseData, {
        headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
      });
    }

    // No tool calls - stream content back as SSE
    const sseLines: string[] = [];
    if (fullContent) {
      sseLines.push(`data: ${JSON.stringify({ choices: [{ delta: { content: fullContent } }] })}`);
    }
    sseLines.push("data: [DONE]");
    return new Response(sseLines.join("\n\n") + "\n\n", {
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
