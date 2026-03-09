const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const credentials = {
      google_analytics: !!Deno.env.get('GOOGLE_ANALYTICS_CREDENTIALS'),
      google_search_console: !!Deno.env.get('GOOGLE_SEARCH_CONSOLE_CREDENTIALS'),
      firecrawl: !!Deno.env.get('FIRECRAWL_API_KEY'),
      evolution_api: !!Deno.env.get('EVOLUTION_API_KEY'),
    };

    return new Response(
      JSON.stringify({ success: true, credentials }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error checking credentials:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Failed to check credentials' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
