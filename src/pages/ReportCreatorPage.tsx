import { useState, useCallback, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { SlideCanvas } from "@/components/reports/SlideCanvas";
import { SlideThumbList } from "@/components/reports/SlideThumbList";
import { SlideData, SlideRenderer, SlideUpdateHandler, ImageSlideHandlers } from "@/components/reports/SlideTemplates";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { ExportPDFButton } from "@/components/reports/ExportPDF";
import {
  Plus, Sparkles, Save, Presentation, ArrowLeft, ChevronLeft, ChevronRight,
  Type, ListChecks, BarChart3, Clock, Activity, ImageIcon
} from "lucide-react";

const CATEGORIES = [
  { value: "design", label: "Design" },
  { value: "development", label: "Development" },
  { value: "security", label: "Security" },
  { value: "seo", label: "SEO" },
] as const;

const SLIDE_TYPES: { type: SlideData["type"]; label: string; icon: React.ReactNode }[] = [
  { type: "title", label: "Title", icon: <Type className="h-4 w-4" /> },
  { type: "task-summary", label: "Task Summary", icon: <ListChecks className="h-4 w-4" /> },
  { type: "category-stats", label: "Category Stats", icon: <BarChart3 className="h-4 w-4" /> },
  { type: "timeline", label: "Timeline", icon: <Clock className="h-4 w-4" /> },
  { type: "metrics", label: "Metrics", icon: <Activity className="h-4 w-4" /> },
  { type: "image", label: "Image", icon: <ImageIcon className="h-4 w-4" /> },
];

const defaultSlide = (type: SlideData["type"]): SlideData => {
  switch (type) {
    case "title":
      return { type: "title", title: "Report Title", bullets: ["Web Development", "SEO"] };
    case "task-summary":
      return { type: "task-summary", title: "Task Summary", bullets: ["Task 1 - In Progress", "Task 2 - Done", "Task 3 - Review"] };
    case "category-stats":
      return { type: "category-stats", title: "Category Breakdown", stats: { design: 25, development: 45, security: 15, seo: 35 } };
    case "timeline":
      return { type: "timeline", title: "Project Timeline", bullets: ["Planning", "Design", "Development", "Testing", "Launch"] };
    case "metrics":
      return { type: "metrics", title: "Key Metrics", stats: { "Total Tasks": 24, "Completed": 16, "In Progress": 5, "Overdue": 3 } };
    case "image":
      return { type: "image", title: "Image Slide", imageUrl: "" };
  }
};

export default function ReportCreatorPage() {
  const navigate = useNavigate();
  const { id: reportId } = useParams<{ id: string }>();
  const { role } = useAuth();
  const isEditMode = !!reportId;

  const [reportTitle, setReportTitle] = useState("Progress Report");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["development", "seo"]);
  const [slides, setSlides] = useState<SlideData[]>([defaultSlide("title")]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [loading, setLoading] = useState(isEditMode);

  // Load existing report in edit mode
  useEffect(() => {
    if (!reportId) return;
    const load = async () => {
      setLoading(true);
      try {
        const [{ data: report, error: rErr }, { data: slideRows, error: sErr }] = await Promise.all([
          supabase.from("reports").select("*").eq("id", reportId).single(),
          supabase.from("report_slides").select("*").eq("report_id", reportId).order("slide_index"),
        ]);
        if (rErr) throw rErr;
        if (report) {
          setReportTitle(report.title);
          setSelectedCategories([report.category]);
        }
        if (!sErr && slideRows && slideRows.length > 0) {
          const parsed: SlideData[] = slideRows.map((row) => {
            const content = row.content as any || {};
            return {
              type: row.slide_type as SlideData["type"],
              title: row.title,
              bullets: content.bullets || undefined,
              stats: content.stats || undefined,
              imageUrl: content.imageUrl || undefined,
            } as SlideData;
          });
          setSlides(parsed);
        }
      } catch (e: any) {
        toast.error("Failed to load report");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [reportId]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const addSlide = (type: SlideData["type"]) => {
    const newSlide = defaultSlide(type);
    setSlides((prev) => [...prev, newSlide]);
    setActiveSlide(slides.length);
  };

  const removeSlide = (index: number) => {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, i) => i !== index));
    setActiveSlide(Math.min(activeSlide, slides.length - 2));
  };

  const updateSlide = useCallback((index: number, updater: (s: SlideData) => SlideData) => {
    setSlides((prev) => prev.map((s, i) => (i === index ? updater(s) : s)));
  }, []);

  const handleImageUpload = useCallback(async (index: number, file: File) => {
    try {
      const fileExt = file.name.split(".").pop();
      const uniqueName = `${crypto.randomUUID()}.${fileExt}`;
      const path = `report-images/${uniqueName}`;

      const { error } = await supabase.storage
        .from("task-files")
        .upload(path, file, { upsert: false });
      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from("task-files")
        .getPublicUrl(path);

      updateSlide(index, (s) => ({ ...s, imageUrl: urlData.publicUrl }));
      toast.success("Image uploaded!");
    } catch (e: any) {
      toast.error(e.message || "Failed to upload image");
    }
  }, [updateSlide]);

  const makeHandlers = useCallback((index: number): ImageSlideHandlers => ({
    disabled: false,
    onTitleChange: (title) => updateSlide(index, (s) => ({ ...s, title })),
    onBulletChange: (bi, value) =>
      updateSlide(index, (s) => ({
        ...s,
        bullets: (s.bullets || []).map((b, i) => (i === bi ? value : b)),
      })),
    onStatChange: (key, value) =>
      updateSlide(index, (s) => ({
        ...s,
        stats: { ...(s.stats || {}), [key]: value },
      })),
    onImageUpload: (file) => handleImageUpload(index, file),
  }), [updateSlide, handleImageUpload]);

  const generateWithAI = async () => {
    if (selectedCategories.length === 0) {
      toast.error("Select at least one category");
      return;
    }
    setGenerating(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-report`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ categories: selectedCategories, reportTitle, prompt: aiPrompt }),
        }
      );

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || "Failed to generate report");
      }

      const data = await response.json();
      if (data.slides && data.slides.length > 0) {
        setSlides(data.slides);
        setActiveSlide(0);
        toast.success(`Generated ${data.slides.length} slides`);
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  const saveReport = async () => {
    if (role !== "admin") {
      toast.error("Only admins can save reports");
      return;
    }
    setSaving(true);
    try {
      let targetId = reportId;

      if (isEditMode && targetId) {
        // Update existing report
        const { error: reportError } = await supabase
          .from("reports")
          .update({
            title: reportTitle,
            category: selectedCategories[0] as any || "development",
            summary: `${slides.length} slides covering ${selectedCategories.join(", ")}`,
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetId);
        if (reportError) throw reportError;

        // Delete old slides and re-insert
        await supabase.from("report_slides").delete().eq("report_id", targetId);
      } else {
        // Create new report
        const { data: report, error: reportError } = await supabase
          .from("reports")
          .insert({
            title: reportTitle,
            category: selectedCategories[0] as any || "development",
            status: "draft" as const,
            summary: `${slides.length} slides covering ${selectedCategories.join(", ")}`,
          })
          .select("id")
          .single();
        if (reportError) throw reportError;
        targetId = report.id;
      }

      const slideRows = slides.map((s, i) => ({
        report_id: targetId!,
        slide_index: i,
        slide_type: s.type,
        title: s.title,
        content: { bullets: s.bullets || [], stats: s.stats || {}, imageUrl: s.imageUrl || "" },
      }));

      const { error: slidesError } = await supabase
        .from("report_slides")
        .insert(slideRows);

      if (slidesError) throw slidesError;

      toast.success(isEditMode ? "Report updated!" : "Report saved!");
      navigate("/reports");
    } catch (e: any) {
      toast.error(e.message || "Failed to save report");
    } finally {
      setSaving(false);
    }
  };

  const handlePresent = useCallback(() => {
    setPresenting(true);
    document.documentElement.requestFullscreen?.();
  }, []);

  const exitPresent = useCallback(() => {
    setPresenting(false);
    if (document.fullscreenElement) document.exitFullscreen?.();
  }, []);

  // Fullscreen presentation mode
  if (presenting) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black flex items-center justify-center"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Escape") exitPresent();
          if (e.key === "ArrowRight" || e.key === " ") setActiveSlide((p) => Math.min(p + 1, slides.length - 1));
          if (e.key === "ArrowLeft") setActiveSlide((p) => Math.max(p - 1, 0));
        }}
        ref={(el) => el?.focus()}
      >
        <SlideCanvas>
          <SlideRenderer slide={slides[activeSlide]} />
        </SlideCanvas>
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4">
          <Button variant="ghost" size="icon" className="text-white/70 hover:text-white" onClick={() => setActiveSlide((p) => Math.max(p - 1, 0))}>
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <span className="text-white/70 text-sm font-mono">{activeSlide + 1} / {slides.length}</span>
          <Button variant="ghost" size="icon" className="text-white/70 hover:text-white" onClick={() => setActiveSlide((p) => Math.min(p + 1, slides.length - 1))}>
            <ChevronRight className="h-6 w-6" />
          </Button>
          <Button variant="ghost" size="sm" className="text-white/70 hover:text-white ml-4" onClick={exitPresent}>
            Exit
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] gap-1.5 md:gap-2 overflow-hidden">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-2 md:gap-3">
        <Button variant="ghost" size="icon" className="h-8 w-8 md:h-9 md:w-9" onClick={() => navigate("/reports")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <Input
          value={reportTitle}
          onChange={(e) => setReportTitle(e.target.value)}
          className="flex-1 min-w-0 max-w-xs font-semibold text-sm md:text-base"
        />
        <div className="flex items-center gap-1.5 md:gap-2 ml-auto">
          <ExportPDFButton slides={slides} reportTitle={reportTitle} />
          <Button variant="outline" size="sm" onClick={handlePresent} disabled={slides.length === 0} className="hidden sm:inline-flex">
            <Presentation className="h-4 w-4 mr-1" /> Present
          </Button>
          <Button variant="outline" size="icon" onClick={handlePresent} disabled={slides.length === 0} className="sm:hidden h-8 w-8">
            <Presentation className="h-4 w-4" />
          </Button>
          {role === "admin" && (
            <Button size="sm" onClick={saveReport} disabled={saving || slides.length === 0}>
              <Save className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">{saving ? "Saving…" : isEditMode ? "Update" : "Save"}</span>
              <span className="sm:hidden">{saving ? "…" : "Save"}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Category picker */}
      <div className="flex flex-wrap items-center gap-2 md:gap-4">
        <span className="text-xs md:text-sm text-muted-foreground font-medium">Categories:</span>
        {CATEGORIES.map((cat) => (
          <label key={cat.value} className="flex items-center gap-2 text-sm cursor-pointer">
            <Checkbox
              checked={selectedCategories.includes(cat.value)}
              onCheckedChange={() => toggleCategory(cat.value)}
            />
            {cat.label}
          </label>
        ))}
      </div>

      {/* Mode tabs + editor */}
      <Tabs defaultValue="manual" className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <TabsList className="w-fit shrink-0">
          <TabsTrigger value="manual">Manual</TabsTrigger>
          <TabsTrigger value="ai">AI Generate</TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="flex-1 min-h-0 mt-2 overflow-hidden data-[state=active]:flex data-[state=active]:flex-col">
          {/* Add slide buttons */}
          <div className="flex flex-wrap gap-1.5 md:gap-2 mb-2 shrink-0">
            {SLIDE_TYPES.map((st) => (
              <Button key={st.type} variant="outline" size="sm" className="text-xs md:text-sm h-8 md:h-9 px-2 md:px-3" onClick={() => addSlide(st.type)}>
                {st.icon}
                <span className="ml-1 hidden sm:inline">{st.label}</span>
              </Button>
            ))}
          </div>
          <SlideEditor
            slides={slides}
            activeSlide={activeSlide}
            onSelect={setActiveSlide}
            onRemove={removeSlide}
            makeHandlers={makeHandlers}
          />
        </TabsContent>

        <TabsContent value="ai" className="flex-1 min-h-0 mt-2 overflow-hidden data-[state=active]:flex data-[state=active]:flex-col">
          <div className="mb-2 shrink-0">
            <div className="space-y-2">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">
                  Custom Instructions (Optional)
                </label>
                <Textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g., Focus only on overdue tasks, create exactly 3 slides, emphasize security concerns..."
                  className="min-h-[60px]"
                />
              </div>
              <div>
                <Button onClick={generateWithAI} disabled={generating} size="sm">
                  <Sparkles className="h-4 w-4 mr-1" />
                  {generating ? "Generating…" : "Generate Report with AI"}
                </Button>
              </div>
            </div>
          </div>
          <SlideEditor
            slides={slides}
            activeSlide={activeSlide}
            onSelect={setActiveSlide}
            onRemove={removeSlide}
            makeHandlers={makeHandlers}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SlideEditor({
  slides,
  activeSlide,
  onSelect,
  onRemove,
  makeHandlers,
}: {
  slides: SlideData[];
  activeSlide: number;
  onSelect: (i: number) => void;
  onRemove: (i: number) => void;
  makeHandlers: (index: number) => SlideUpdateHandler;
}) {
  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-0 gap-3">
      {/* Thumbnails - horizontal scroll on mobile, vertical sidebar on desktop */}
      <div className="md:hidden w-full shrink-0">
        <div className="flex gap-2 overflow-x-auto pb-2 px-1 snap-x snap-mandatory">
          {slides.map((slide, i) => (
            <button
              key={i}
              onClick={() => onSelect(i)}
              className={`relative shrink-0 w-24 aspect-video rounded-lg overflow-hidden border-2 transition-all snap-start ${
                i === activeSlide ? "border-primary shadow-md" : "border-border"
              }`}
            >
              <div className="absolute inset-0" style={{ transform: "scale(0.05)", transformOrigin: "top left", width: 1920, height: 1080 }}>
                <SlideRenderer slide={slide} />
              </div>
              <div className="absolute bottom-0.5 left-0.5 bg-foreground/80 text-background text-[8px] font-mono px-1 py-0.5 rounded">
                {i + 1}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Thumbnails sidebar - desktop */}
      <div className="hidden md:block w-[160px] lg:w-[180px] shrink-0 border border-border rounded-xl bg-card overflow-y-auto">
        <SlideThumbList slides={slides} activeIndex={activeSlide} onSelect={onSelect} />
      </div>

      {/* Main canvas */}
      <div className="flex-1 relative rounded-xl border border-border bg-muted overflow-hidden min-h-[240px] md:min-h-0">
        {slides.length > 0 ? (
          <>
            <SlideCanvas>
              <SlideRenderer slide={slides[activeSlide]} handlers={makeHandlers(activeSlide)} />
            </SlideCanvas>
            {/* Nav overlay */}
            <div className="absolute bottom-2 md:bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 md:gap-3 bg-card/90 backdrop-blur-sm rounded-full px-3 md:px-4 py-1.5 md:py-2 border border-border shadow-sm">
              <Button variant="ghost" size="icon" className="h-6 w-6 md:h-7 md:w-7" onClick={() => onSelect(Math.max(activeSlide - 1, 0))} disabled={activeSlide === 0}>
                <ChevronLeft className="h-3.5 w-3.5 md:h-4 md:w-4" />
              </Button>
              <span className="text-[10px] md:text-xs font-mono text-muted-foreground">{activeSlide + 1}/{slides.length}</span>
              <Button variant="ghost" size="icon" className="h-6 w-6 md:h-7 md:w-7" onClick={() => onSelect(Math.min(activeSlide + 1, slides.length - 1))} disabled={activeSlide === slides.length - 1}>
                <ChevronRight className="h-3.5 w-3.5 md:h-4 md:w-4" />
              </Button>
              {slides.length > 1 && (
                <Button variant="ghost" size="icon" className="h-6 w-6 md:h-7 md:w-7 text-destructive" onClick={() => onRemove(activeSlide)}>
                  ✕
                </Button>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            Add a slide to get started
          </div>
        )}
      </div>
    </div>
  );
}
