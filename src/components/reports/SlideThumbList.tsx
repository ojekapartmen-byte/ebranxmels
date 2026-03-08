import { SlideData, SlideRenderer } from "./SlideTemplates";

interface SlideThumbListProps {
  slides: SlideData[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export function SlideThumbList({ slides, activeIndex, onSelect }: SlideThumbListProps) {
  return (
    <div className="flex flex-col gap-3 p-3 overflow-y-auto">
      {slides.map((slide, i) => (
        <button
          key={i}
          onClick={() => onSelect(i)}
          className={`relative w-full aspect-video rounded-lg overflow-hidden border-2 transition-all hover:border-primary/50 ${
            i === activeIndex ? "border-primary shadow-md" : "border-border"
          }`}
        >
          <div className="absolute inset-0" style={{ transform: "scale(0.1)", transformOrigin: "top left", width: 1920, height: 1080 }}>
            <SlideRenderer slide={slide} />
          </div>
          <div className="absolute bottom-1 left-1 bg-foreground/80 text-background text-[10px] font-mono px-1.5 py-0.5 rounded">
            {i + 1}
          </div>
        </button>
      ))}
    </div>
  );
}
