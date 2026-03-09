

## Website Traffic Crawler - Google Analytics + Firecrawl

### Overview
Build a new "Website Analytics" page that lets users crawl multiple websites for SEO audit data using **Firecrawl**, and integrate **Google Analytics Data API** to pull traffic stats. Since Google Analytics is not available as a Lovable connector, we'll use a service account approach with the GA4 Data API.

### Step 1: Connect Firecrawl
- Link the existing Firecrawl connector to this project for website crawling capabilities

### Step 2: Create Edge Functions

**`firecrawl-scrape`** - Scrape single URL (content, links, metadata)
**`firecrawl-map`** - Discover all URLs on a website (sitemap)
**`firecrawl-crawl`** - Recursively crawl entire website

**`google-analytics`** - Fetch traffic data from GA4 Data API
- Uses service account JSON key (stored as secret `GOOGLE_ANALYTICS_CREDENTIALS`)
- Generates JWT token, exchanges for access token
- Calls GA4 Data API (`runReport`) to get pageviews, sessions, users, bounce rate
- Accepts `propertyId` and date range as parameters

### Step 3: Store website configs in database
New table `tracked_websites`:
- `id`, `user_id`, `url`, `name`, `ga_property_id` (nullable), `created_at`
- RLS: users can manage their own rows

### Step 4: Create frontend API layer
**`src/lib/api/firecrawl.ts`** - Client functions for scrape/map/crawl
**`src/hooks/useWebsiteAnalytics.ts`** - React Query hooks for fetching data

### Step 5: Create the Analytics page
**`src/pages/WebAnalyticsPage.tsx`**:
- Form to add websites (URL + optional GA property ID)
- List of tracked websites with actions: Scrape, Map, Crawl, View Traffic
- Results panel showing crawl data and GA traffic stats in cards/charts
- Use existing Recharts for traffic visualization

### Step 6: Update routing & navigation
- Add `/analytics` route in `App.tsx`
- Add "Web Analytics" menu item in `AppSidebar.tsx` with `Globe` icon

### Setup required from user
1. **Firecrawl**: Will be connected via Lovable connector (automatic)
2. **Google Analytics**: User needs to:
   - Create a service account in Google Cloud Console
   - Enable Google Analytics Data API
   - Download the JSON key file
   - Add the service account email as a viewer in GA4 property
   - Provide the JSON key as a secret (`GOOGLE_ANALYTICS_CREDENTIALS`)
   - Provide GA4 property IDs for each tracked website

### Files to create/edit
- **Create**: `supabase/functions/firecrawl-scrape/index.ts`
- **Create**: `supabase/functions/firecrawl-map/index.ts`
- **Create**: `supabase/functions/firecrawl-crawl/index.ts`
- **Create**: `supabase/functions/google-analytics/index.ts`
- **Create**: `src/lib/api/firecrawl.ts`
- **Create**: `src/pages/WebAnalyticsPage.tsx`
- **Create**: DB migration for `tracked_websites` table
- **Edit**: `src/App.tsx` (add route)
- **Edit**: `src/components/dashboard/AppSidebar.tsx` (add menu)

