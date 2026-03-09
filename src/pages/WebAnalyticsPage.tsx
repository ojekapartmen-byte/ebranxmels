import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { firecrawlApi, analyticsApi, searchConsoleApi } from "@/lib/api/firecrawl";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Globe,
  Plus,
  Trash2,
  Search,
  Map,
  ScanLine,
  BarChart3,
  ExternalLink,
  Loader2,
  LinkIcon,
  TrendingUp,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type TrackedWebsite = {
  id: string;
  user_id: string;
  url: string;
  name: string;
  ga_property_id: string | null;
  gsc_site_url: string | null;
  created_at: string;
};

export default function WebAnalyticsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [newUrl, setNewUrl] = useState("");
  const [newName, setNewName] = useState("");
  const [newGaId, setNewGaId] = useState("");
  const [newGscUrl, setNewGscUrl] = useState("");

  const [activeTab, setActiveTab] = useState<string>("websites");
  const [selectedSite, setSelectedSite] = useState<TrackedWebsite | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [scrapeResult, setScrapeResult] = useState<any>(null);
  const [mapResult, setMapResult] = useState<any>(null);
  const [crawlResult, setCrawlResult] = useState<any>(null);
  const [gaResult, setGaResult] = useState<any>(null);
  const [gscResult, setGscResult] = useState<any>(null);

  const { data: websites = [], isLoading } = useQuery({
    queryKey: ["tracked_websites"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tracked_websites" as any)
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as TrackedWebsite[];
    },
    enabled: !!user,
  });

  const addWebsite = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("tracked_websites" as any).insert({
        user_id: user!.id,
        url: newUrl,
        name: newName || new URL(newUrl.startsWith("http") ? newUrl : `https://${newUrl}`).hostname,
        ga_property_id: newGaId || null,
        gsc_site_url: newGscUrl || null,
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tracked_websites"] });
      setNewUrl("");
      setNewName("");
      setNewGaId("");
      setNewGscUrl("");
      toast({ title: "Website added" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteWebsite = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tracked_websites" as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tracked_websites"] });
      if (selectedSite) setSelectedSite(null);
      toast({ title: "Website removed" });
    },
  });

  const handleScrape = async (site: TrackedWebsite) => {
    setSelectedSite(site);
    setActionLoading("scrape");
    setActiveTab("results");
    setScrapeResult(null);
    try {
      const res = await firecrawlApi.scrape(site.url, { formats: ["markdown", "links"] });
      setScrapeResult(res);
      if (!res.success) toast({ title: "Scrape failed", description: res.error, variant: "destructive" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleMap = async (site: TrackedWebsite) => {
    setSelectedSite(site);
    setActionLoading("map");
    setActiveTab("results");
    setMapResult(null);
    try {
      const res = await firecrawlApi.map(site.url, { limit: 200 });
      setMapResult(res);
      if (!res.success) toast({ title: "Map failed", description: res.error, variant: "destructive" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCrawl = async (site: TrackedWebsite) => {
    setSelectedSite(site);
    setActionLoading("crawl");
    setActiveTab("results");
    setCrawlResult(null);
    try {
      const res = await firecrawlApi.crawl(site.url, { limit: 20 });
      setCrawlResult(res);
      if (!res.success) toast({ title: "Crawl failed", description: res.error, variant: "destructive" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleTraffic = async (site: TrackedWebsite) => {
    if (!site.ga_property_id) {
      toast({ title: "No GA Property ID", description: "Add a GA4 property ID to this website first.", variant: "destructive" });
      return;
    }
    setSelectedSite(site);
    setActionLoading("traffic");
    setActiveTab("traffic");
    setGaResult(null);
    try {
      const res = await analyticsApi.getTraffic(site.ga_property_id);
      setGaResult(res);
      if (!res.success) toast({ title: "GA fetch failed", description: res.error, variant: "destructive" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setActionLoading(null);
    }
  };

  const handleGsc = async (site: TrackedWebsite) => {
    if (!site.gsc_site_url) {
      toast({ title: "No GSC Site URL", description: "Add a Search Console site URL to this website first.", variant: "destructive" });
      return;
    }
    setSelectedSite(site);
    setActionLoading("gsc");
    setActiveTab("search-console");
    setGscResult(null);
    try {
      const res = await searchConsoleApi.getPerformance(site.gsc_site_url);
      setGscResult(res);
      if (!res.success) toast({ title: "GSC fetch failed", description: res.error, variant: "destructive" });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setActionLoading(null);
    }
  };

  const parseGaChartData = () => {
    if (!gaResult?.data?.rows) return [];
    return gaResult.data.rows.map((row: any) => {
      const date = row.dimensionValues?.[0]?.value || "";
      const obj: any = { date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}` };
      gaResult.data.metricHeaders?.forEach((h: any, i: number) => {
        obj[h.name] = parseFloat(row.metricValues?.[i]?.value || "0");
      });
      return obj;
    });
  };

  const links = mapResult?.links || mapResult?.data?.links || [];
  const scrapeContent = scrapeResult?.data?.markdown || scrapeResult?.markdown || "";
  const scrapeLinks = scrapeResult?.data?.links || scrapeResult?.links || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Web Analytics</h1>
        <p className="text-muted-foreground">Crawl websites, view traffic & search console data</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="websites">Websites</TabsTrigger>
          <TabsTrigger value="results">Crawl Results</TabsTrigger>
          <TabsTrigger value="traffic">Traffic</TabsTrigger>
          <TabsTrigger value="search-console">Search Console</TabsTrigger>
        </TabsList>

        {/* ---- WEBSITES TAB ---- */}
        <TabsContent value="websites" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Plus className="h-4 w-4" /> Add Website
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <Input placeholder="https://example.com" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} />
                <Input placeholder="Name (optional)" value={newName} onChange={(e) => setNewName(e.target.value)} />
                <Input placeholder="GA4 Property ID" value={newGaId} onChange={(e) => setNewGaId(e.target.value)} />
                <Input placeholder="GSC Site URL (sc-domain:example.com)" value={newGscUrl} onChange={(e) => setNewGscUrl(e.target.value)} />
                <Button onClick={() => addWebsite.mutate()} disabled={!newUrl || addWebsite.isPending}>
                  {addWebsite.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {isLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
          ) : websites.length === 0 ? (
            <Card className="py-12 text-center text-muted-foreground">No websites tracked yet. Add one above.</Card>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {websites.map((site) => (
                <Card key={site.id} className="flex flex-col">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="min-w-0">
                        <CardTitle className="text-base truncate">{site.name}</CardTitle>
                        <CardDescription className="truncate">{site.url}</CardDescription>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => deleteWebsite.mutate(site.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {site.ga_property_id && (
                        <Badge variant="secondary" className="text-xs">GA: {site.ga_property_id}</Badge>
                      )}
                      {site.gsc_site_url && (
                        <Badge variant="outline" className="text-xs">GSC: {site.gsc_site_url}</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="mt-auto flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleScrape(site)} disabled={!!actionLoading}>
                      <ScanLine className="mr-1 h-3 w-3" /> Scrape
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleMap(site)} disabled={!!actionLoading}>
                      <Map className="mr-1 h-3 w-3" /> Map
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleCrawl(site)} disabled={!!actionLoading}>
                      <Search className="mr-1 h-3 w-3" /> Crawl
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleTraffic(site)} disabled={!!actionLoading || !site.ga_property_id}>
                      <BarChart3 className="mr-1 h-3 w-3" /> Traffic
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleGsc(site)} disabled={!!actionLoading || !site.gsc_site_url}>
                      <TrendingUp className="mr-1 h-3 w-3" /> GSC
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ---- RESULTS TAB ---- */}
        <TabsContent value="results" className="space-y-4">
          {actionLoading && ["scrape", "map", "crawl"].includes(actionLoading) && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {actionLoading === "scrape" && "Scraping..."}
              {actionLoading === "map" && "Mapping..."}
              {actionLoading === "crawl" && "Crawling..."}
            </div>
          )}

          {selectedSite && (
            <Badge variant="outline" className="gap-1">
              <Globe className="h-3 w-3" /> {selectedSite.name}
            </Badge>
          )}

          {scrapeContent && (
            <Card>
              <CardHeader><CardTitle className="text-base">Scrape Content</CardTitle></CardHeader>
              <CardContent>
                <ScrollArea className="h-80">
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <ReactMarkdown>{scrapeContent}</ReactMarkdown>
                  </div>
                </ScrollArea>
                {scrapeLinks.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">Links found: {scrapeLinks.length}</p>
                    <ScrollArea className="h-40">
                      <ul className="space-y-1 text-xs">
                        {scrapeLinks.slice(0, 50).map((l: string, i: number) => (
                          <li key={i} className="flex items-center gap-1 text-muted-foreground">
                            <LinkIcon className="h-3 w-3 shrink-0" />
                            <a href={l} target="_blank" rel="noopener noreferrer" className="truncate hover:text-primary">{l}</a>
                          </li>
                        ))}
                      </ul>
                    </ScrollArea>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {links.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Site Map ({links.length} URLs)</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-64">
                  <ul className="space-y-1 text-xs">
                    {links.map((l: string, i: number) => (
                      <li key={i} className="flex items-center gap-1 text-muted-foreground">
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <a href={l} target="_blank" rel="noopener noreferrer" className="truncate hover:text-primary">{l}</a>
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {crawlResult && (crawlResult.data || crawlResult.status) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Crawl Results</CardTitle>
                <CardDescription>
                  Status: {crawlResult.status || "completed"} — {crawlResult.completed || crawlResult.data?.length || 0} pages
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-64">
                  <pre className="text-xs bg-muted p-3 rounded overflow-auto">
                    {JSON.stringify(crawlResult, null, 2)}
                  </pre>
                </ScrollArea>
              </CardContent>
            </Card>
          )}

          {!actionLoading && !scrapeContent && links.length === 0 && !crawlResult && (
            <Card className="py-12 text-center text-muted-foreground">
              Select a website and action to see results here.
            </Card>
          )}
        </TabsContent>

        {/* ---- TRAFFIC TAB ---- */}
        <TabsContent value="traffic" className="space-y-4">
          {actionLoading === "traffic" && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Fetching traffic data...
            </div>
          )}

          {gaResult?.success && gaResult.data?.rows ? (
            <>
              <div className="grid gap-3 sm:grid-cols-4">
                {gaResult.data.metricHeaders?.map((h: any, i: number) => {
                  const total = gaResult.data.rows.reduce(
                    (sum: number, r: any) => sum + parseFloat(r.metricValues?.[i]?.value || "0"),
                    0
                  );
                  return (
                    <Card key={h.name}>
                      <CardHeader className="pb-1">
                        <CardDescription className="text-xs capitalize">{h.name.replace(/([A-Z])/g, " $1")}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-bold text-foreground">
                          {h.name === "bounceRate"
                            ? `${(total / gaResult.data.rows.length * 100).toFixed(1)}%`
                            : total.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              <Card>
                <CardHeader><CardTitle className="text-base">Traffic Over Time</CardTitle></CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={parseGaChartData()}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                      <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                      <Line type="monotone" dataKey="sessions" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="screenPageViews" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </>
          ) : gaResult && !gaResult.success ? (
            <Card className="py-12 text-center">
              <p className="text-destructive font-medium">Error: {gaResult.error}</p>
              <p className="text-xs text-muted-foreground mt-2">Make sure GOOGLE_ANALYTICS_CREDENTIALS secret is configured and the service account has access.</p>
            </Card>
          ) : !actionLoading ? (
            <Card className="py-12 text-center text-muted-foreground">
              Select a website with a GA4 property ID and click "Traffic" to view data.
            </Card>
          ) : null}
        </TabsContent>

        {/* ---- SEARCH CONSOLE TAB ---- */}
        <TabsContent value="search-console" className="space-y-4">
          {actionLoading === "gsc" && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Fetching Search Console data...
            </div>
          )}

          {gscResult?.success && gscResult.data ? (
            <>
              {/* Summary cards */}
              <div className="grid gap-3 sm:grid-cols-4">
                <Card>
                  <CardHeader className="pb-1"><CardDescription className="text-xs">Total Clicks</CardDescription></CardHeader>
                  <CardContent><p className="text-2xl font-bold text-foreground">{gscResult.data.totals.clicks.toLocaleString()}</p></CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-1"><CardDescription className="text-xs">Total Impressions</CardDescription></CardHeader>
                  <CardContent><p className="text-2xl font-bold text-foreground">{gscResult.data.totals.impressions.toLocaleString()}</p></CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-1"><CardDescription className="text-xs">Average CTR</CardDescription></CardHeader>
                  <CardContent><p className="text-2xl font-bold text-foreground">{(gscResult.data.totals.ctr * 100).toFixed(2)}%</p></CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-1"><CardDescription className="text-xs">Average Position</CardDescription></CardHeader>
                  <CardContent><p className="text-2xl font-bold text-foreground">{gscResult.data.totals.position.toFixed(1)}</p></CardContent>
                </Card>
              </div>

              {/* Chart */}
              {gscResult.data.dates.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-base">Search Performance Over Time</CardTitle></CardHeader>
                  <CardContent className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={gscResult.data.dates.map((r: any) => ({
                        date: r.keys[0],
                        clicks: r.clicks,
                        impressions: r.impressions,
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                        <Line type="monotone" dataKey="clicks" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="impressions" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              {/* Top Queries */}
              {gscResult.data.queries.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-base">Top Queries</CardTitle></CardHeader>
                  <CardContent>
                    <ScrollArea className="h-80">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Query</TableHead>
                            <TableHead className="text-right">Clicks</TableHead>
                            <TableHead className="text-right">Impressions</TableHead>
                            <TableHead className="text-right">CTR</TableHead>
                            <TableHead className="text-right">Position</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {gscResult.data.queries.map((row: any, i: number) => (
                            <TableRow key={i}>
                              <TableCell className="font-medium text-sm">{row.keys[0]}</TableCell>
                              <TableCell className="text-right">{row.clicks}</TableCell>
                              <TableCell className="text-right">{row.impressions}</TableCell>
                              <TableCell className="text-right">{(row.ctr * 100).toFixed(2)}%</TableCell>
                              <TableCell className="text-right">{row.position.toFixed(1)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </CardContent>
                </Card>
              )}

              {/* Top Pages */}
              {gscResult.data.pages.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-base">Top Pages</CardTitle></CardHeader>
                  <CardContent>
                    <ScrollArea className="h-80">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Page</TableHead>
                            <TableHead className="text-right">Clicks</TableHead>
                            <TableHead className="text-right">Impressions</TableHead>
                            <TableHead className="text-right">CTR</TableHead>
                            <TableHead className="text-right">Position</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {gscResult.data.pages.map((row: any, i: number) => (
                            <TableRow key={i}>
                              <TableCell className="font-medium text-xs max-w-[300px] truncate">
                                <a href={row.keys[0]} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                                  {row.keys[0]}
                                </a>
                              </TableCell>
                              <TableCell className="text-right">{row.clicks}</TableCell>
                              <TableCell className="text-right">{row.impressions}</TableCell>
                              <TableCell className="text-right">{(row.ctr * 100).toFixed(2)}%</TableCell>
                              <TableCell className="text-right">{row.position.toFixed(1)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </CardContent>
                </Card>
              )}
            </>
          ) : gscResult && !gscResult.success ? (
            <Card className="py-12 text-center">
              <p className="text-destructive font-medium">Error: {gscResult.error}</p>
              <p className="text-xs text-muted-foreground mt-2">
                Make sure GOOGLE_SEARCH_CONSOLE_CREDENTIALS (or GOOGLE_ANALYTICS_CREDENTIALS) is configured and the service account has access to the Search Console property.
              </p>
            </Card>
          ) : !actionLoading ? (
            <Card className="py-12 text-center text-muted-foreground">
              Select a website with a GSC site URL and click "GSC" to view search performance data.
            </Card>
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
