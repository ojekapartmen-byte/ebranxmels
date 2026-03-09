import { supabase } from '@/integrations/supabase/client';

type FirecrawlResponse<T = any> = {
  success: boolean;
  error?: string;
  data?: T;
};

export const firecrawlApi = {
  async scrape(url: string, options?: { formats?: string[]; onlyMainContent?: boolean }): Promise<FirecrawlResponse> {
    const { data, error } = await supabase.functions.invoke('firecrawl-scrape', {
      body: { url, options },
    });
    if (error) return { success: false, error: error.message };
    return data;
  },

  async map(url: string, options?: { search?: string; limit?: number; includeSubdomains?: boolean }): Promise<FirecrawlResponse> {
    const { data, error } = await supabase.functions.invoke('firecrawl-map', {
      body: { url, options },
    });
    if (error) return { success: false, error: error.message };
    return data;
  },

  async crawl(url: string, options?: { limit?: number; maxDepth?: number }): Promise<FirecrawlResponse> {
    const { data, error } = await supabase.functions.invoke('firecrawl-crawl', {
      body: { url, options },
    });
    if (error) return { success: false, error: error.message };
    return data;
  },
};

export const analyticsApi = {
  async getTraffic(propertyId: string, startDate?: string, endDate?: string): Promise<FirecrawlResponse> {
    const { data, error } = await supabase.functions.invoke('google-analytics', {
      body: { propertyId, startDate, endDate },
    });
    if (error) return { success: false, error: error.message };
    return data;
  },
};

export const searchConsoleApi = {
  async getPerformance(siteUrl: string, startDate?: string, endDate?: string): Promise<FirecrawlResponse> {
    const { data, error } = await supabase.functions.invoke('google-search-console', {
      body: { siteUrl, startDate, endDate },
    });
    if (error) return { success: false, error: error.message };
    return data;
  },
};
