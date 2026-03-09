import { Task } from "@/types/dashboard";
import { EditableText, EditableNumber } from "./EditableText";

export interface SlideData {
  type: "title" | "task-summary" | "category-stats" | "timeline" | "metrics" | "image";
  title: string;
  bullets?: string[];
  stats?: Record<string, number | string>;
  tasks?: Task[];
  imageUrl?: string;
}

export interface SlideUpdateHandler {
  onTitleChange?: (title: string) => void;
  onBulletChange?: (index: number, value: string) => void;
  onBulletAdd?: () => void;
  onBulletRemove?: (index: number) => void;
  onStatChange?: (key: string, value: number | string) => void;
  disabled?: boolean;
}

const categoryColors: Record<string, string> = {
  design: "hsl(var(--category-design))",
  development: "hsl(var(--category-dev))",
  security: "hsl(var(--category-security))",
  seo: "hsl(var(--category-seo))",
};

interface SlideProps {
  slide: SlideData;
  handlers?: SlideUpdateHandler;
}

export function TitleSlide({ slide, handlers }: SlideProps) {
  const disabled = handlers?.disabled ?? true;
  return (
    <div className="slide-content flex flex-col items-center justify-center h-full bg-gradient-to-br from-[hsl(var(--primary)/0.05)] to-[hsl(var(--primary)/0.15)] p-[120px]">
      <div className="w-[160px] h-[6px] rounded-full bg-primary mb-[60px]" />
      <h1 className="text-[96px] font-bold text-foreground text-center leading-tight">
        <EditableText
          value={slide.title}
          onChange={(v) => handlers?.onTitleChange?.(v)}
          disabled={disabled}
          placeholder="Report Title"
        />
      </h1>
      {slide.bullets && slide.bullets.length > 0 && (
        <p className="text-[36px] text-muted-foreground mt-[40px] text-center">
          {slide.bullets.map((b, i) => (
            <span key={i}>
              {i > 0 && " • "}
              <EditableText
                value={b}
                onChange={(v) => handlers?.onBulletChange?.(i, v)}
                disabled={disabled}
                placeholder="Category"
                className="inline"
              />
            </span>
          ))}
        </p>
      )}
      <div className="mt-[80px] text-[28px] text-muted-foreground font-mono">
        {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
      </div>
    </div>
  );
}

export function TaskSummarySlide({ slide, handlers }: SlideProps) {
  const disabled = handlers?.disabled ?? true;
  return (
    <div className="slide-content flex flex-col h-full p-[80px]">
      <h2 className="text-[64px] font-bold text-foreground mb-[50px]">
        <EditableText
          value={slide.title}
          onChange={(v) => handlers?.onTitleChange?.(v)}
          disabled={disabled}
          placeholder="Slide Title"
        />
      </h2>
      <div className="flex-1 overflow-hidden">
        <div className="grid grid-cols-1 gap-[20px]">
          {(slide.bullets || []).slice(0, 10).map((item, i) => (
            <div key={i} className="flex items-center gap-[24px] bg-[hsl(var(--surface-2))] rounded-[16px] px-[40px] py-[24px]">
              <div className="w-[12px] h-[12px] rounded-full bg-primary shrink-0" />
              <span className="text-[32px] text-foreground flex-1">
                <EditableText
                  value={item}
                  onChange={(v) => handlers?.onBulletChange?.(i, v)}
                  disabled={disabled}
                  placeholder="Task item"
                />
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CategoryStatsSlide({ slide, handlers }: SlideProps) {
  const disabled = handlers?.disabled ?? true;
  const stats = slide.stats || {};
  const entries = Object.entries(stats);
  return (
    <div className="slide-content flex flex-col h-full p-[80px]">
      <h2 className="text-[64px] font-bold text-foreground mb-[60px]">
        <EditableText
          value={slide.title}
          onChange={(v) => handlers?.onTitleChange?.(v)}
          disabled={disabled}
          placeholder="Slide Title"
        />
      </h2>
      <div className="flex-1 grid grid-cols-2 gap-[40px]">
        {entries.map(([key, value]) => {
          const color = categoryColors[key] || "hsl(var(--primary))";
          const numVal = typeof value === "number" ? value : parseInt(String(value)) || 0;
          return (
            <div key={key} className="flex flex-col gap-[20px] bg-[hsl(var(--surface-2))] rounded-[24px] p-[48px]">
              <span className="text-[28px] font-semibold uppercase tracking-wider text-muted-foreground">{key}</span>
              <span className="text-[72px] font-bold" style={{ color }}>
                <EditableNumber
                  value={numVal}
                  onChange={(v) => handlers?.onStatChange?.(key, v)}
                  disabled={disabled}
                />
              </span>
              <div className="w-full h-[12px] rounded-full bg-[hsl(var(--surface-3))]">
                <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(numVal, 100)}%`, backgroundColor: color }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TimelineSlide({ slide, handlers }: SlideProps) {
  const disabled = handlers?.disabled ?? true;
  return (
    <div className="slide-content flex flex-col h-full p-[80px]">
      <h2 className="text-[64px] font-bold text-foreground mb-[60px]">
        <EditableText
          value={slide.title}
          onChange={(v) => handlers?.onTitleChange?.(v)}
          disabled={disabled}
          placeholder="Slide Title"
        />
      </h2>
      <div className="flex-1 flex items-center">
        <div className="relative w-full">
          <div className="absolute top-[24px] left-0 right-0 h-[4px] bg-[hsl(var(--border))]" />
          <div className="flex justify-between">
            {(slide.bullets || []).slice(0, 6).map((item, i) => (
              <div key={i} className="flex flex-col items-center gap-[16px] relative z-10">
                <div className="w-[48px] h-[48px] rounded-full bg-primary flex items-center justify-center text-[24px] font-bold text-primary-foreground">
                  {i + 1}
                </div>
                <span className="text-[24px] text-foreground text-center max-w-[240px]">
                  <EditableText
                    value={item}
                    onChange={(v) => handlers?.onBulletChange?.(i, v)}
                    disabled={disabled}
                    placeholder="Phase"
                  />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MetricsSlide({ slide, handlers }: SlideProps) {
  const disabled = handlers?.disabled ?? true;
  const stats = slide.stats || {};
  const entries = Object.entries(stats);
  return (
    <div className="slide-content flex flex-col h-full p-[80px]">
      <h2 className="text-[64px] font-bold text-foreground mb-[60px]">
        <EditableText
          value={slide.title}
          onChange={(v) => handlers?.onTitleChange?.(v)}
          disabled={disabled}
          placeholder="Slide Title"
        />
      </h2>
      <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 gap-[40px]">
        {entries.map(([key, value]) => {
          const numVal = typeof value === "number" ? value : parseInt(String(value)) || 0;
          return (
            <div key={key} className="flex flex-col items-center justify-center bg-[hsl(var(--surface-2))] rounded-[24px] p-[40px]">
              <span className="text-[80px] font-bold text-primary">
                <EditableNumber
                  value={numVal}
                  onChange={(v) => handlers?.onStatChange?.(key, v)}
                  disabled={disabled}
                />
              </span>
              <span className="text-[28px] text-muted-foreground mt-[12px] text-center">{key}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface ImageSlideHandlers extends SlideUpdateHandler {
  onImageUpload?: (file: File) => void;
}

export function ImageSlide({ slide, handlers }: SlideProps & { handlers?: ImageSlideHandlers }) {
  const disabled = handlers?.disabled ?? true;
  const imageHandlers = handlers as ImageSlideHandlers | undefined;

  return (
    <div className="slide-content flex flex-col h-full p-[80px]">
      <h2 className="text-[64px] font-bold text-foreground mb-[40px]">
        <EditableText
          value={slide.title}
          onChange={(v) => handlers?.onTitleChange?.(v)}
          disabled={disabled}
          placeholder="Slide Title"
        />
      </h2>
      <div className="flex-1 flex items-center justify-center overflow-hidden rounded-[24px] bg-[hsl(var(--surface-2))]">
        {slide.imageUrl ? (
          <img
            src={slide.imageUrl}
            alt={slide.title}
            className="max-w-full max-h-full object-contain"
          />
        ) : (
          <label className={`flex flex-col items-center justify-center gap-[24px] cursor-pointer w-full h-full ${disabled ? 'cursor-default' : 'hover:bg-[hsl(var(--surface-3))]'} transition-colors rounded-[24px]`}>
            <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="hsl(var(--muted-foreground))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span className="text-[32px] text-muted-foreground">
              {disabled ? "No image" : "Click to upload image"}
            </span>
            {!disabled && (
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) imageHandlers?.onImageUpload?.(file);
                }}
              />
            )}
          </label>
        )}
      </div>
      {slide.imageUrl && !disabled && (
        <div className="mt-[20px] flex justify-center">
          <label className="text-[24px] text-primary cursor-pointer hover:underline">
            Change image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) imageHandlers?.onImageUpload?.(file);
              }}
            />
          </label>
        </div>
      )}
    </div>
  );
}

export function SlideRenderer({ slide, handlers }: SlideProps & { handlers?: ImageSlideHandlers }) {
  switch (slide.type) {
    case "title": return <TitleSlide slide={slide} handlers={handlers} />;
    case "task-summary": return <TaskSummarySlide slide={slide} handlers={handlers} />;
    case "category-stats": return <CategoryStatsSlide slide={slide} handlers={handlers} />;
    case "timeline": return <TimelineSlide slide={slide} handlers={handlers} />;
    case "metrics": return <MetricsSlide slide={slide} handlers={handlers} />;
    case "image": return <ImageSlide slide={slide} handlers={handlers} />;
    default: return <TaskSummarySlide slide={slide} handlers={handlers} />;
  }
}
