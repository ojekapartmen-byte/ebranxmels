import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
  ExternalLink, Copy, Eye, EyeOff, ArrowLeft, Upload, Image,
  FileText, CalendarIcon, X
} from "lucide-react";
import MediaUploader from "@/components/library/MediaUploader";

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
  extra_data: Record<string, any>;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

const categoryConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  account: { label: "Account", color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", icon: <User className="h-3.5 w-3.5" /> },
  credential: { label: "Credential", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: <Key className="h-3.5 w-3.5" /> },
  note: { label: "Note", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", icon: <StickyNote className="h-3.5 w-3.5" /> },
};

interface CustomField {
  key: string;
  value: string;
}

const emptyForm: Omit<LibraryEntry, "id" | "user_id" | "created_at" | "updated_at"> & { custom_fields: CustomField[]; due_date: string } = {
  title: "", category: "account", username: null, email: null,
  password_hint: null, url: null, notes: null,
  social_links: {}, extra_data: {}, avatar_url: null,
  custom_fields: [], due_date: "",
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
    if (error) { toast.error("Failed to load library"); return; }
    setEntries((data as unknown as LibraryEntry[]) || []);
    setLoading(false);
  };

  useEffect(() => { fetchEntries(); }, [user]);

  const handleSave = async () => {
    if (!user || !form.title.trim()) { toast.error("Nama aset wajib diisi"); return; }
    const { custom_fields, due_date, ...rest } = form;
    const extraData = { ...rest.extra_data, custom_fields, due_date };
    const payload = { ...rest, user_id: user.id, social_links: rest.social_links as any, extra_data: extraData as any };

    if (editMode && selected) {
      const { error } = await supabase.from("library_entries").update(payload).eq("id", selected.id);
      if (error) { toast.error("Update failed"); return; }
      toast.success("Entry updated");
    } else {
      const { error } = await supabase.from("library_entries").insert(payload);
      if (error) { toast.error("Create failed"); return; }
      toast.success("Entry created");
    }
    setDialogOpen(false);
    setEditMode(false);
    setForm(emptyForm);
    await fetchEntries();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("library_entries").delete().eq("id", id);
    if (error) { toast.error("Delete failed"); return; }
    toast.success("Entry deleted");
    if (selected?.id === id) setSelected(null);
    await fetchEntries();
  };

  const openEdit = (entry: LibraryEntry) => {
    const ed = (entry.extra_data || {}) as Record<string, any>;
    setForm({
      title: entry.title, category: entry.category, username: entry.username,
      email: entry.email, password_hint: entry.password_hint, url: entry.url,
      notes: entry.notes, social_links: entry.social_links || {},
      extra_data: entry.extra_data || {}, avatar_url: entry.avatar_url,
      custom_fields: ed.custom_fields || [],
      due_date: ed.due_date || "",
    });
    setEditMode(true);
    setSelected(entry);
    setDialogOpen(true);
  };

  const openCreate = () => {
    setForm(emptyForm);
    setEditMode(false);
    setDialogOpen(false);
    setTimeout(() => setDialogOpen(true), 50);
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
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
    <div className="h-[calc(100vh-5rem)] md:h-[calc(100vh-5rem)] flex gap-0 overflow-hidden rounded-xl border border-border bg-card">
      {/* LEFT PANEL - List (hidden on mobile when detail is shown) */}
      <div className={`w-full md:w-[340px] lg:w-[380px] md:border-r border-border flex flex-col shrink-0 ${
        isMobile && mobileShowDetail ? "hidden" : ""
      }`}>
        {/* Search + Filter Header */}
        <div className="p-3 border-b border-border space-y-2">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search or type a command"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
            </div>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" onClick={openCreate} className="gap-1.5 shrink-0">
                  <Plus className="h-3.5 w-3.5" />
                  Create
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto p-0">
                <DialogHeader className="px-4 pt-4 pb-2">
                  <DialogTitle className="text-base font-bold">
                    {editMode ? "Edit Aset (Ebran Perpus)" : "Tambah Aset Baru (Ebran Perpus)"}
                  </DialogTitle>
                </DialogHeader>
                <div className="px-4 pb-4 space-y-4">
                  {/* INFORMASI DASAR */}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2 border-b border-emerald-200 dark:border-emerald-800 pb-1">
                      Informasi Dasar
                    </div>
                    <div className="grid grid-cols-2 gap-3 mb-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Nama Aset</Label>
                        <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Vercel, Lovable" className="h-8 text-sm" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Kategori</Label>
                        <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                          <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="account">Alat Dev</SelectItem>
                            <SelectItem value="credential">Credential</SelectItem>
                            <SelectItem value="note">Note</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">URL Website</Label>
                      <Input value={form.url || ""} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." className="h-8 text-sm" />
                    </div>
                  </div>

                  {/* UNGGAH MEDIA ASET */}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2 border-b border-emerald-200 dark:border-emerald-800 pb-1">
                      Unggah Media Aset (Ikon / Gambar Unggulan)
                    </div>
                    <div className="flex items-center gap-3 p-3 rounded-lg border border-dashed border-border bg-muted/30">
                      <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <Image className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground">Pratinjau Ikon / Thumbnail</p>
                        <p className="text-[10px] text-muted-foreground/70">(Pilih Satu)</p>
                      </div>
                      <Button size="sm" variant="outline" className="shrink-0 h-7 text-xs" onClick={() => document.getElementById('icon-upload')?.click()}>
                        Pilih File
                      </Button>
                      <input id="icon-upload" type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const url = URL.createObjectURL(file);
                          setForm({ ...form, avatar_url: url });
                        }
                      }} />
                    </div>
                  </div>

                  {/* UNGGAH MEDIA DOKUMENTASI */}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2 border-b border-emerald-200 dark:border-emerald-800 pb-1">
                      Unggah Media Dokumentasi (Banyak File)
                    </div>
                    {editMode && selected && user ? (
                      <MediaUploader
                        userId={user.id}
                        entryId={selected.id}
                        mediaUrls={(form.extra_data as Record<string, any>)?.media_urls || []}
                        onMediaChange={(urls) => setForm({ ...form, extra_data: { ...form.extra_data, media_urls: urls } })}
                      />
                    ) : (
                      <div className="flex items-center gap-3 p-3 rounded-lg border border-dashed border-border bg-muted/30">
                        <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center shrink-0">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-muted-foreground">Unggah Gambar, Video, PDF Dok.</p>
                          <p className="text-[10px] text-muted-foreground/70">(Mendukung Banyak File)</p>
                        </div>
                        <Button size="sm" variant="outline" className="shrink-0 h-7 text-xs" disabled>
                          Pilih File
                        </Button>
                      </div>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-1">Format file: PNG, JPG, JPEG, GIF, PDF, MP4</p>
                  </div>

                  {/* DATA LANJUTAN & INTEGRASI */}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2 border-b border-emerald-200 dark:border-emerald-800 pb-1">
                      Data Lanjutan & Integrasi
                    </div>
                    <div className="space-y-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Tanggal Jatuh Tempo</Label>
                        <Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="h-8 text-sm" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Field Kustom (Bisa Ditambah Berkali kali)</Label>
                        {form.custom_fields.map((field, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <Input
                              value={field.key}
                              onChange={(e) => {
                                const updated = [...form.custom_fields];
                                updated[i] = { ...updated[i], key: e.target.value };
                                setForm({ ...form, custom_fields: updated });
                              }}
                              placeholder="Key"
                              className="h-8 text-sm flex-1"
                            />
                            <Input
                              value={field.value}
                              type={field.key.toLowerCase().includes("secret") || field.key.toLowerCase().includes("password") || field.key.toLowerCase().includes("api") ? "password" : "text"}
                              onChange={(e) => {
                                const updated = [...form.custom_fields];
                                updated[i] = { ...updated[i], value: e.target.value };
                                setForm({ ...form, custom_fields: updated });
                              }}
                              placeholder="value"
                              className="h-8 text-sm flex-1"
                            />
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 shrink-0" onClick={() => {
                              setForm({ ...form, custom_fields: form.custom_fields.filter((_, idx) => idx !== i) });
                            }}>
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full h-8 text-xs gap-1"
                          onClick={() => setForm({ ...form, custom_fields: [...form.custom_fields, { key: "", value: "" }] })}
                        >
                          <Plus className="h-3 w-3" /> Tambah Field Kustom Baru
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Footer Buttons */}
                  <div className="flex justify-end gap-2 pt-2 border-t border-border">
                    <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>
                      Batal
                    </Button>
                    <Button size="sm" onClick={handleSave} className="bg-emerald-700 hover:bg-emerald-800 text-white">
                      {editMode ? "Update Aset" : "Simpan Aset"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          <div className="flex gap-1.5">
            {["all", "account", "credential", "note"].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCat(cat)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  filterCat === cat
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {cat === "all" ? "All" : categoryConfig[cat]?.label}
              </button>
            ))}
          </div>
        </div>

        {/* Entry List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-muted-foreground text-sm gap-1">
              <StickyNote className="h-5 w-5" />
              <span>No entries found</span>
            </div>
          ) : (
            filtered.map((entry) => (
              <button
                key={entry.id}
                onClick={() => handleSelectEntry(entry)}
                className={`w-full flex items-center gap-3 px-3 py-3 text-left border-b border-border transition-colors hover:bg-muted/50 ${
                  selected?.id === entry.id ? "bg-muted" : ""
                }`}
              >
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                    {initials(entry.title)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-foreground truncate">{entry.title}</div>
                  <div className="text-xs text-muted-foreground truncate">
                    {entry.username ? `@${entry.username}` : entry.email || "No details"}
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>

      {/* RIGHT PANEL - Detail (full screen on mobile when selected) */}
      <div className={`flex-1 flex-col overflow-y-auto ${
        isMobile ? (mobileShowDetail ? "flex" : "hidden") : "hidden md:flex"
      }`}>
        {selected ? (
          <div className="p-4 md:p-6 max-w-2xl mx-auto w-full space-y-5 md:space-y-6">
            {/* Mobile back button */}
            {isMobile && (
              <button
                onClick={() => setMobileShowDetail(false)}
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors -ml-1"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
            )}
            {/* Header */}
            <div className="flex items-start gap-3 md:gap-4">
              <Avatar className="h-12 w-12 md:h-16 md:w-16">
                <AvatarFallback className="bg-primary/10 text-primary text-lg md:text-xl font-bold">
                  {initials(selected.title)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg md:text-xl font-semibold text-foreground">{selected.title}</h2>
                {selected.username && (
                  <p className="text-sm text-muted-foreground">@{selected.username}</p>
                )}
                <Badge className={`mt-1.5 ${categoryConfig[selected.category]?.color || "bg-secondary text-secondary-foreground"}`}>
                  {categoryConfig[selected.category]?.label || selected.category}
                </Badge>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button size="sm" variant="outline" onClick={() => openEdit(selected)}>
                  <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                </Button>
                <Button size="sm" variant="destructive" onClick={() => handleDelete(selected.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {/* Notes */}
            {selected.notes && (
              <Card className="p-4">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Private Note</h3>
                <p className="text-sm text-foreground whitespace-pre-wrap">{selected.notes}</p>
              </Card>
            )}

            {/* Media */}
            {((selected.extra_data as any)?.media_urls?.length > 0) && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Media</h3>
                <MediaUploader
                  userId={user?.id || ""}
                  entryId={selected.id}
                  mediaUrls={(selected.extra_data as any)?.media_urls || []}
                  onMediaChange={() => {}}
                  readOnly
                />
              </div>
            )}

            {/* Details Grid */}
            <div className="space-y-3">
              {selected.email && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-sm text-foreground flex-1 truncate">{selected.email}</span>
                  <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => copyToClipboard(selected.email!, "Email")}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
              {selected.username && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <User className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-sm text-foreground flex-1 truncate">@{selected.username}</span>
                  <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => copyToClipboard(selected.username!, "Username")}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
              {selected.password_hint && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Key className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-sm text-foreground flex-1 truncate">
                    {showPassword ? selected.password_hint : "••••••••••"}
                  </span>
                  <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => copyToClipboard(selected.password_hint!, "Password hint")}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
              {selected.url && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
                  <a href={selected.url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex-1 truncate">
                    {selected.url}
                  </a>
                  <Button size="sm" variant="ghost" className="h-7 px-2" asChild>
                    <a href={selected.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" /></a>
                  </Button>
                </div>
              )}
            </div>

            {/* Social Links */}
            {selected.social_links && Object.keys(selected.social_links).length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Social Links</h3>
                <div className="flex gap-3">
                  {Object.entries(selected.social_links).map(([platform, url]) => {
                    const icons: Record<string, React.ReactNode> = {
                      twitter: <Twitter className="h-5 w-5" />,
                      instagram: <Instagram className="h-5 w-5" />,
                      facebook: <Facebook className="h-5 w-5" />,
                      linkedin: <Linkedin className="h-5 w-5" />,
                    };
                    return (
                      <a
                        key={platform}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center h-10 w-10 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
                        title={platform}
                      >
                        {icons[platform.toLowerCase()] || <Globe className="h-5 w-5" />}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Metadata */}
            <div className="text-xs text-muted-foreground pt-4 border-t border-border">
              Created: {new Date(selected.created_at).toLocaleDateString()} · Updated: {new Date(selected.updated_at).toLocaleDateString()}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-2">
            <Key className="h-10 w-10 opacity-30" />
            <p className="text-sm">Select an entry to view details</p>
          </div>
        )}
      </div>
    </div>
  );
}
