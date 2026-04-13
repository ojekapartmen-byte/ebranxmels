import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Search, Plus, Mail, Globe, User, Key, StickyNote, Trash2,
  Twitter, Instagram, Facebook, Linkedin, ChevronRight, Pencil,
  ExternalLink, Copy, Eye, EyeOff, ArrowLeft
} from "lucide-react";

interface LibraryEntry {
  id: string;
  user_id: string;
  title: string;
  category: string;
  username: string | null;
  email: string | null;
  password_hint: string | null;
  url: string | null;
  notes: string | null;
  social_links: Record<string, string>;
  extra_data: Record<string, string>;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

// Konfigurasi Kategori Final
const categoryConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  account: { 
    label: "Alat Dev", 
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", 
    icon: <User className="h-3.5 w-3.5" /> 
  },
  credential: { 
    label: "Credential", 
    color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", 
    icon: <Key className="h-3.5 w-3.5" /> 
  },
  note: { 
    label: "Note", 
    color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", 
    icon: <StickyNote className="h-3.5 w-3.5" /> 
  },
};

const emptyForm: Omit<LibraryEntry, "id" | "user_id" | "created_at" | "updated_at"> = {
  title: "", category: "account", username: null, email: null,
  password_hint: null, url: null, notes: null,
  social_links: {}, extra_data: {}, avatar_url: null,
};

export default function LibraryPage() {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [selected, setSelected] = useState<LibraryEntry | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchEntries = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("library_entries")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) { toast.error("Gagal memuat library"); return; }
    setEntries((data as unknown as LibraryEntry[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchEntries(); }, [user]);

  const handleSave = async () => {
    if (!user || !form.title.trim()) { toast.error("Judul wajib diisi"); return; }
    const payload = { ...form, user_id: user.id, social_links: form.social_links as any, extra_data: form.extra_data as any };

    if (editMode && selected) {
      const { error } = await supabase.from("library_entries").update(payload).eq("id", selected.id);
      if (error) { toast.error("Gagal memperbarui"); return; }
      toast.success("Entry berhasil diperbarui");
    } else {
      const { error } = await supabase.from("library_entries").insert(payload);
      if (error) { toast.error("Gagal membuat"); return; }
      toast.success("Entry berhasil dibuat");
    }
    setDialogOpen(false);
    setEditMode(false);
    setForm(emptyForm);
    await fetchEntries();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("library_entries").delete().eq("id", id);
    if (error) { toast.error("Gagal menghapus"); return; }
    toast.success("Entry dihapus");
    if (selected?.id === id) setSelected(null);
    await fetchEntries();
  };

  const openEdit = (entry: LibraryEntry) => {
    setForm({
      title: entry.title, category: entry.category, username: entry.username,
      email: entry.email, password_hint: entry.password_hint, url: entry.url,
      notes: entry.notes, social_links: entry.social_links || {},
      extra_data: entry.extra_data || {}, avatar_url: entry.avatar_url,
    });
    setEditMode(true);
    setSelected(entry);
    setDialogOpen(true);
  };

  const openCreate = () => {
    setForm(emptyForm);
    setEditMode(false);
    setDialogOpen(true);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} disalin`);
  };

  const filtered = entries.filter((e) => {
    const matchSearch = e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.email?.toLowerCase().includes(search.toLowerCase()) ||
      e.username?.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "all" || e.category === filterCat;
    return matchSearch && matchCat;
  });

  const initials = (title: string) => title.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();

  const handleSelectEntry = (entry: LibraryEntry) => {
    setSelected(entry);
    setShowPassword(false);
    if (isMobile) setMobileShowDetail(true);
  };

  return (
    <div className="h-[calc(100vh-5rem)] flex gap-0 overflow-hidden rounded-xl border border-border bg-card">
      {/* LEFT PANEL */}
      <div className={`w-full md:w-[340px] lg:w-[380px] md:border-r border-border flex flex-col shrink-0 ${
        isMobile && mobileShowDetail ? "hidden" : "flex"
      }`}>
        <div className="p-3 border-b border-border space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cari alat atau akun..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" onClick={openCreate} className="gap-1.5 shrink-0">
                  <Plus className="h-3.5 w-3.5" />
                  Tambah
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editMode ? "Edit Entry" : "Entry Baru"}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Judul *</Label>
                      <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Contoh: GitHub" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Kategori</Label>
                      <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="account">Email</SelectItem>
                          <SelectItem value="credential">Sosial Media</SelectItem>
                          <SelectItem value="note">wordpress</SelectItem>
                          <SelectItem value="note">website</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Username</Label>
                      <Input value={form.username || ""} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="@username" />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Email</Label>
                      <Input value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Password Hint / Password</Label>
                    <Input value={form.password_hint || ""} onChange={(e) => setForm({ ...form, password_hint: e.target.value })} placeholder="Simpan hint atau password" />
                  </div>
                  <div className="space-y-1.5">
                    <Label>URL</Label>
                    <Input value={form.url || ""} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Catatan</Label>
                    <Textarea value={form.notes || ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Catatan tambahan..." rows={3} />
                  </div>
                  <Button onClick={handleSave} className="w-full">{editMode ? "Simpan Perubahan" : "Buat Baru"}</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {["all", "account", "credential", "note"].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all shrink-0 ${
                  filterCat === cat
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {cat === "all" ? "Semua" : categoryConfig[cat]?.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground text-sm italic">Memuat...</div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground text-sm gap-1 opacity-50">
              <StickyNote className="h-5 w-5" />
              <span>Tidak ada data</span>
            </div>
          ) : (
            filtered.map((entry) => (
              <button
                key={entry.id}
                onClick={() => handleSelectEntry(entry)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-border/50 transition-all hover:bg-muted/50 ${
                  selected?.id === entry.id ? "bg-muted border-l-2 border-l-primary" : ""
                }`}
              >
                <Avatar className="h-10 w-10 shrink-0 border border-border">
                  <AvatarFallback className="bg-primary/5 text-primary text-xs font-bold">
                    {initials(entry.title)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-foreground truncate">{entry.title}</div>
                  <div className="text-[11px] text-muted-foreground truncate font-mono">
                    {entry.username ? `@${entry.username}` : entry.email || "No details"}
                  </div>
                </div>
                <ChevronRight className={`h-4 w-4 text-muted-foreground/50 transition-transform ${selected?.id === entry.id ? "translate-x-1" : ""}`} />
              </button>
            ))
          )}
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className={`flex-1 flex-col overflow-y-auto bg-card/50 ${
        isMobile ? (mobileShowDetail ? "flex" : "hidden") : "hidden md:flex"
      }`}>
        {selected ? (
          <div className="p-4 md:p-8 max-w-3xl mx-auto w-full space-y-6">
            {isMobile && (
              <Button variant="ghost" size="sm" onClick={() => setMobileShowDetail(false)} className="-ml-2 mb-2 text-muted-foreground">
                <ArrowLeft className="h-4 w-4 mr-1" /> Kembali
              </Button>
            )}
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                  <AvatarFallback className="bg-primary/10 text-primary text-xl font-black">
                    {initials(selected.title)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-foreground">{selected.title}</h2>
                  <Badge className={`mt-1 font-bold ${categoryConfig[selected.category]?.color || "bg-secondary text-secondary-foreground"}`}>
                    {categoryConfig[selected.category]?.label || selected.category}
                  </Badge>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => openEdit(selected)} className="bg-background">
                  <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
                </Button>
                <Button variant="destructive" size="sm" onClick={() => handleDelete(selected.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="grid gap-4">
              {selected.notes && (
                <Card className="p-4 border-l-4 border-l-primary shadow-sm">
                  <h3 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-2">Catatan Privat</h3>
                  <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{selected.notes}</p>
                </Card>
              )}

              <div className="grid gap-3">
                {selected.email && (
                  <div className="group flex items-center gap-3 p-3.5 rounded-xl bg-background border border-border hover:border-primary/30 transition-all">
                    <Mail className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-tighter">Email</p>
                      <p className="text-sm font-medium truncate">{selected.email}</p>
                    </div>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => copyToClipboard(selected.email!, "Email")}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
                {selected.username && (
                  <div className="group flex items-center gap-3 p-3.5 rounded-xl bg-background border border-border hover:border-primary/30 transition-all">
                    <User className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-tighter">Username</p>
                      <p className="text-sm font-medium truncate">@{selected.username}</p>
                    </div>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => copyToClipboard(selected.username!, "Username")}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
                {selected.password_hint && (
                  <div className="group flex items-center gap-3 p-3.5 rounded-xl bg-background border border-border hover:border-primary/30 transition-all">
                    <Key className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-tighter">Password / Hint</p>
                      <p className="text-sm font-mono tracking-tight font-semibold">
                        {showPassword ? selected.password_hint : "••••••••••••"}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => copyToClipboard(selected.password_hint!, "Password")}>
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
                {selected.url && (
                  <div className="group flex items-center gap-3 p-3.5 rounded-xl bg-background border border-border hover:border-primary/30 transition-all">
                    <Globe className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-tighter">Website URL</p>
                      <a href={selected.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-primary hover:underline truncate block">
                        {selected.url}
                      </a>
                    </div>
                    <Button size="icon" variant="ghost" className="h-8 w-8" asChild>
                      <a href={selected.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" /></a>
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="text-[10px] text-muted-foreground pt-6 border-t border-border flex justify-between font-mono">
              <span>Dibuat: {new Date(selected.created_at).toLocaleDateString()}</span>
              <span>Diperbarui: {new Date(selected.updated_at).toLocaleDateString()}</span>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-3 opacity-20 select-none">
            <Key className="h-16 w-16" />
            <p className="text-sm font-bold tracking-widest uppercase">Pilih item untuk melihat detail</p>
          </div>
        )}
      </div>
    </div>
  );
}
