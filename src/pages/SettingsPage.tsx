import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Loader2, MessageSquare } from "lucide-react";

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [existingId, setExistingId] = useState<string | null>(null);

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
        <p className="text-muted-foreground text-sm">Kelola pengaturan notifikasi Anda.</p>
      </div>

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
