import { CommentAttachment } from "@/hooks/useTaskComments";
import { FileText, Download } from "lucide-react";

interface Props {
  attachments: CommentAttachment[];
  isOwn: boolean;
}

export function CommentAttachmentList({ attachments, isOwn }: Props) {
  if (!attachments.length) return null;

  return (
    <div className={`flex flex-col gap-1.5 mt-1 ${isOwn ? "items-end" : "items-start"}`}>
      {attachments.map((att, i) => {
        const isImage = att.type.startsWith("image/");
        if (isImage) {
          return (
            <a
              key={i}
              href={att.url}
              target="_blank"
              rel="noreferrer"
              className="block rounded-lg overflow-hidden border border-border max-w-[200px] hover:opacity-90 transition-opacity"
            >
              <img
                src={att.url}
                alt={att.name}
                className="w-full h-auto max-h-[150px] object-cover"
                loading="lazy"
              />
            </a>
          );
        }

        return (
          <a
            key={i}
            href={att.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/50 px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <FileText className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate max-w-[140px]">{att.name}</span>
            <Download className="h-3 w-3 shrink-0" />
          </a>
        );
      })}
    </div>
  );
}
