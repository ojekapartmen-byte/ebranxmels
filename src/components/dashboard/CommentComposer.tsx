import { useState, useRef } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Paperclip, Send, X, FileText, Image as ImageIcon, Loader2 } from "lucide-react";
import { useUploadCommentFile, CommentAttachment } from "@/hooks/useTaskComments";

interface Props {
  onSend: (content: string, attachments: CommentAttachment[]) => void;
  isSending: boolean;
}

export function CommentComposer({ onSend, isSending }: Props) {
  const [draft, setDraft] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<Map<string, string>>(new Map());
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadFile = useUploadCommentFile();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setSelectedFiles((prev) => [...prev, ...files]);

    // Generate previews for images
    files.forEach((file) => {
      if (file.type.startsWith("image/")) {
        const url = URL.createObjectURL(file);
        setPreviews((prev) => new Map(prev).set(file.name + file.size, url));
      }
    });

    // Reset input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = (index: number) => {
    const file = selectedFiles[index];
    const key = file.name + file.size;
    setPreviews((prev) => {
      const next = new Map(prev);
      const url = next.get(key);
      if (url) URL.revokeObjectURL(url);
      next.delete(key);
      return next;
    });
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSend = async () => {
    const content = draft.trim();
    if (!content && selectedFiles.length === 0) return;

    let attachments: CommentAttachment[] = [];
    if (selectedFiles.length > 0) {
      setUploading(true);
      try {
        attachments = await Promise.all(
          selectedFiles.map((f) => uploadFile.mutateAsync(f))
        );
      } catch {
        setUploading(false);
        return;
      }
      setUploading(false);
    }

    onSend(content || "(attachment)", attachments);
    setDraft("");
    setSelectedFiles([]);
    // Clean up preview URLs
    previews.forEach((url) => URL.revokeObjectURL(url));
    setPreviews(new Map());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  };

  const isDisabled = (!draft.trim() && selectedFiles.length === 0) || isSending || uploading;
  const isImage = (file: File) => file.type.startsWith("image/");

  return (
    <div className="px-6 pb-5 pt-3 shrink-0 border-t border-border bg-background space-y-2">
      {/* File preview strip */}
      {selectedFiles.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedFiles.map((file, i) => {
            const key = file.name + file.size;
            const previewUrl = previews.get(key);
            return (
              <div
                key={key + i}
                className="relative group flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-2 py-1.5 text-xs"
              >
                {isImage(file) && previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={file.name}
                    className="h-8 w-8 rounded object-cover"
                  />
                ) : (
                  <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                )}
                <span className="max-w-[100px] truncate text-muted-foreground">
                  {file.name}
                </span>
                <button
                  onClick={() => removeFile(i)}
                  className="ml-1 rounded-full p-0.5 hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex gap-2 items-end">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*,.pdf,.doc,.docx"
          multiple
          className="hidden"
          onChange={handleFileSelect}
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="shrink-0"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          <Paperclip className="h-4 w-4" />
        </Button>
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write a comment… (Ctrl+Enter to send)"
          className="resize-none min-h-[70px] text-sm"
        />
        <Button
          size="icon"
          onClick={handleSend}
          disabled={isDisabled}
          className="shrink-0"
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>
    </div>
  );
}
