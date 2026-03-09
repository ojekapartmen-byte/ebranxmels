const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

function base64url(data: Uint8Array): string {
  return btoa(String.fromCharCode(...data))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64urlStr(str: string): string {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function getAccessToken(credentials: any): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/webmasters.readonly',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now,
  };

  const encodedHeader = base64urlStr(JSON.stringify(header));
  const encodedPayload = base64urlStr(JSON.stringify(payload));
  const signInput = `${encodedHeader}.${encodedPayload}`;

  const pemContent = credentials.private_key
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\n/g, '');
  const binaryKey = Uint8Array.from(atob(pemContent), (c) => c.charCodeAt(0));

  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    binaryKey,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signInput)
  );

  const jwt = `${signInput}.${base64url(new Uint8Array(signature))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok) {
    throw new Error(`Token exchange failed: ${JSON.stringify(tokenData)}`);
  }
  return tokenData.access_token;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { siteUrl, startDate, endDate, dimensions, rowLimit } = await req.json();

    if (!siteUrl) {
      return new Response(
        JSON.stringify({ success: false, error: 'siteUrl is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Try GSC-specific credentials first, fall back to GA credentials
    const credentialsStr = Deno.env.get('GOOGLE_SEARCH_CONSOLE_CREDENTIALS') || Deno.env.get('GOOGLE_ANALYTICS_CREDENTIALS');
    if (!credentialsStr) {
      return new Response(
        JSON.stringify({ success: false, error: 'Google credentials not configured. Add GOOGLE_SEARCH_CONSOLE_CREDENTIALS or GOOGLE_ANALYTICS_CREDENTIALS secret.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const credentials = JSON.parse(credentialsStr);
    const accessToken = await getAccessToken(credentials);

    const encodedSiteUrl = encodeURIComponent(siteUrl);

    // Fetch queries performance
    const queriesBody = {
      startDate: startDate || new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10),
      endDate: endDate || new Date().toISOString().slice(0, 10),
      dimensions: dimensions || ['query'],
      rowLimit: rowLimit || 50,
    };

    console.log('Fetching GSC data for site:', siteUrl);

    const queriesRes = await fetch(
      `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodedSiteUrl}/searchAnalytics/query`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(queriesBody),
      }
    );

    const queriesData = await queriesRes.json();
    if (!queriesRes.ok) {
      console.error('GSC API error:', queriesData);
      return new Response(
        JSON.stringify({ success: false, error: queriesData.error?.message || 'GSC API request failed' }),
        { status: queriesRes.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch pages performance
    const pagesBody = {
      ...queriesBody,
      dimensions: ['page'],
      rowLimit: rowLimit || 50,
    };

    const pagesRes = await fetch(
      `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodedSiteUrl}/searchAnalytics/query`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(pagesBody),
      }
    );

    const pagesData = await pagesRes.json();

    // Fetch date-level data for chart
    const dateBody = {
      ...queriesBody,
      dimensions: ['date'],
      rowLimit: 90,
    };

    const dateRes = await fetch(
      `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodedSiteUrl}/searchAnalytics/query`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dateBody),
      }
    );

    const dateData = await dateRes.json();

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          queries: queriesData.rows || [],
          pages: pagesData.rows || [],
          dates: dateData.rows || [],
          totals: {
            clicks: (queriesData.rows || []).reduce((s: number, r: any) => s + (r.clicks || 0), 0),
            impressions: (queriesData.rows || []).reduce((s: number, r: any) => s + (r.impressions || 0), 0),
            ctr: (queriesData.rows || []).reduce((s: number, r: any) => s + (r.ctr || 0), 0) / Math.max((queriesData.rows || []).length, 1),
            position: (queriesData.rows || []).reduce((s: number, r: any) => s + (r.position || 0), 0) / Math.max((queriesData.rows || []).length, 1),
          },
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error fetching GSC data:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Failed to fetch GSC data' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
