import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ImagePlus, X, FileVideo, FileAudio, FileText, Loader2 } from "lucide-react";

interface MediaUploaderProps {
  userId: string;
  entryId: string;
  mediaUrls: string[];
  onMediaChange: (urls: string[]) => void;
  readOnly?: boolean;
}

const getFileIcon = (url: string) => {
  const ext = url.split(".").pop()?.toLowerCase() || "";
  if (["mp4", "webm", "mov"].includes(ext)) return <FileVideo className="h-5 w-5" />;
  if (["mp3", "wav", "ogg"].includes(ext)) return <FileAudio className="h-5 w-5" />;
  if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)) return null; // will show image
  return <FileText className="h-5 w-5" />;
};

const isImage = (url: string) => {
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() || "";
  return ["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext);
};

export default function MediaUploader({ userId, entryId, mediaUrls, onMediaChange, readOnly }: MediaUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const newUrls: string[] = [];

    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`${file.name} exceeds 10MB limit`);
        continue;
      }

      const ext = file.name.split(".").pop();
      const path = `${userId}/${entryId}/${crypto.randomUUID()}.${ext}`;

      const { error } = await supabase.storage.from("library-media").upload(path, file);
      if (error) {
        toast.error(`Failed to upload ${file.name}`);
        continue;
      }

      const { data: urlData } = supabase.storage.from("library-media").getPublicUrl(path);
      newUrls.push(urlData.publicUrl);
    }

    if (newUrls.length > 0) {
      onMediaChange([...mediaUrls, ...newUrls]);
      toast.success(`${newUrls.length} file(s) uploaded`);
    }

    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleRemove = async (url: string) => {
    // Extract path from URL
    const bucketUrl = supabase.storage.from("library-media").getPublicUrl("").data.publicUrl;
    const path = url.replace(bucketUrl, "");

    await supabase.storage.from("library-media").remove([path]);
    onMediaChange(mediaUrls.filter((u) => u !== url));
    toast.success("Media removed");
  };

  return (
    <div className="space-y-3">
      {mediaUrls.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {mediaUrls.map((url, i) => (
            <div key={i} className="relative group rounded-lg overflow-hidden border border-border bg-muted aspect-square">
              {isImage(url) ? (
                <img src={url} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  {getFileIcon(url)}
                </div>
              )}
              {!readOnly && (
                <button
                  onClick={() => handleRemove(url)}
                  className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {!readOnly && (
        <>
          <input ref={inputRef} type="file" multiple accept="image/*,video/*,audio/*,.pdf,.doc,.docx" onChange={handleUpload} className="hidden" />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full gap-2"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            {uploading ? "Uploading..." : "Add Media"}
          </Button>
        </>
      )}
    </div>
  );
}
