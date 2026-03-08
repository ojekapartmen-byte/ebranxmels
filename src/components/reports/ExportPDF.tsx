import { useState, useRef, useCallback } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { SlideData, SlideRenderer } from "./SlideTemplates";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface ExportPDFProps {
  slides: SlideData[];
  reportTitle: string;
}

export function ExportPDFButton({ slides, reportTitle }: ExportPDFProps) {
  const [exporting, setExporting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const exportPDF = useCallback(async () => {
    if (slides.length === 0) {
      toast.error("No slides to export");
      return;
    }

    setExporting(true);
    toast.info("Generating PDF...");

    try {
      const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [1920, 1080] });
      const container = containerRef.current!;

      for (let i = 0; i < slides.length; i++) {
        if (i > 0) pdf.addPage([1920, 1080], "landscape");

        // Render slide into the offscreen container
        const slideEl = container.children[i] as HTMLElement;
        const canvas = await html2canvas(slideEl, {
          width: 1920,
          height: 1080,
          scale: 2,
          useCORS: true,
          backgroundColor: null,
          logging: false,
        });

        const imgData = canvas.toDataURL("image/jpeg", 0.92);
        pdf.addImage(imgData, "JPEG", 0, 0, 1920, 1080);
      }

      pdf.save(`${reportTitle.replace(/[^a-zA-Z0-9]/g, "_")}.pdf`);
      toast.success("PDF exported successfully!");
    } catch (e: any) {
      console.error("PDF export error:", e);
      toast.error("Failed to export PDF");
    } finally {
      setExporting(false);
    }
  }, [slides, reportTitle]);

  return (
    <>
      <Button variant="outline" size="sm" onClick={exportPDF} disabled={exporting || slides.length === 0}>
        {exporting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
        {exporting ? "Exporting…" : "Export PDF"}
      </Button>

      {/* Offscreen render container for html2canvas */}
      <div
        ref={containerRef}
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-9999px",
          top: 0,
          width: 1920,
          pointerEvents: "none",
          opacity: 0,
        }}
      >
        {slides.map((slide, i) => (
          <div key={i} style={{ width: 1920, height: 1080, overflow: "hidden" }}>
            <SlideRenderer slide={slide} />
          </div>
        ))}
      </div>
    </>
  );
}
