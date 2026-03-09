import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, MessageSquare, Key, CheckCircle2, XCircle, ExternalLink, RefreshCw } from "lucide-react";

interface CredentialsStatus {
  google_analytics: boolean;
  google_search_console: boolean;
  firecrawl: boolean;
  evolution_api: boolean;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [existingId, setExistingId] = useState<string | null>(null);

  const [credentials, setCredentials] = useState<CredentialsStatus | null>(null);
  const [credentialsLoading, setCredentialsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("user_notification_channels")
      .select("*")
      .eq("user_id", user.id)
      .eq("channel", "whatsapp")
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setWhatsappNumber(data.whatsapp_number || "");
          setIsActive(data.is_active);
          setExistingId(data.id);
        }
        setLoading(false);
      });
  }, [user]);

  const fetchCredentials = async () => {
    setCredentialsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('check-credentials');
      if (error) throw error;
      if (data?.success) {
        setCredentials(data.credentials);
      }
    } catch (err) {
      console.error('Failed to fetch credentials status:', err);
    } finally {
      setCredentialsLoading(false);
    }
  };

  useEffect(() => {
    fetchCredentials();
  }, []);

  const handleSave = async () => {
    if (!user) return;

    const cleaned = whatsappNumber.replace(/\D/g, "");
    if (cleaned.length < 10) {
      toast({ title: "Nomor tidak valid", description: "Minimal 10 digit angka dengan kode negara (contoh: 6281234567890)", variant: "destructive" });
      return;
    }

    setSaving(true);
    let error;

    if (existingId) {
      ({ error } = await supabase
        .from("user_notification_channels")
        .update({ whatsapp_number: cleaned, is_active: isActive, updated_at: new Date().toISOString() })
        .eq("id", existingId));
    } else {
      const res = await supabase
        .from("user_notification_channels")
        .insert({ user_id: user.id, whatsapp_number: cleaned, is_active: isActive, channel: "whatsapp" })
        .select()
        .single();
      error = res.error;
      if (res.data) setExistingId(res.data.id);
    }

    setSaving(false);

    if (error) {
      toast({ title: "Gagal menyimpan", description: error.message, variant: "destructive" });
    } else {
      setWhatsappNumber(cleaned);
      toast({ title: "Berhasil disimpan", description: "Pengaturan notifikasi WhatsApp telah diperbarui." });
    }
  };

  const credentialItems = [
    { key: 'google_analytics', label: 'Google Analytics', description: 'GA4 traffic & metrics' },
    { key: 'google_search_console', label: 'Google Search Console', description: 'Search performance data' },
    { key: 'firecrawl', label: 'Firecrawl', description: 'Web scraping & crawling' },
    { key: 'evolution_api', label: 'Evolution API (WhatsApp)', description: 'WhatsApp notifications' },
  ] as const;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground text-sm">Kelola pengaturan notifikasi dan kredensial API.</p>
      </div>

      {/* API Credentials Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Key className="h-5 w-5 text-primary" />
              API Credentials
            </CardTitle>
            <Button variant="ghost" size="icon" onClick={fetchCredentials} disabled={credentialsLoading}>
              <RefreshCw className={`h-4 w-4 ${credentialsLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <CardDescription>
            Status kredensial API yang terkonfigurasi di Supabase Edge Functions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {credentialsLoading ? (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : credentials ? (
            <div className="space-y-3">
              {credentialItems.map((item) => (
                <div key={item.key} className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                  <div>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                  {credentials[item.key] ? (
                    <Badge variant="default" className="bg-green-600 hover:bg-green-600 gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Configured
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="gap-1">
                      <XCircle className="h-3 w-3" />
                      Not Set
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Gagal memuat status kredensial.</p>
          )}

          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground mb-2">
              Untuk mengonfigurasi kredensial, tambahkan secrets di Supabase Dashboard.
            </p>
            <Button variant="outline" size="sm" asChild>
              <a
                href="https://supabase.com/dashboard/project/phvwbnmpfsernqdckcav/settings/functions"
                target="_blank"
                rel="noopener noreferrer"
                className="gap-2"
              >
                <ExternalLink className="h-3 w-3" />
                Buka Supabase Secrets
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp Notifications Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <MessageSquare className="h-5 w-5 text-primary" />
            Notifikasi WhatsApp
          </CardTitle>
          <CardDescription>
            Masukkan nomor WhatsApp Anda untuk menerima notifikasi task & komentar baru.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="whatsapp">Nomor WhatsApp</Label>
            <Input
              id="whatsapp"
              placeholder="6281234567890"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value.replace(/[^0-9]/g, ""))}
              maxLength={15}
            />
            <p className="text-xs text-muted-foreground">
              Format: kode negara + nomor, tanpa + atau spasi. Contoh: 6281234567890
            </p>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="active">Aktifkan Notifikasi</Label>
              <p className="text-xs text-muted-foreground">Terima notifikasi via WhatsApp</p>
            </div>
            <Switch id="active" checked={isActive} onCheckedChange={setIsActive} />
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full">
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Simpan
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
