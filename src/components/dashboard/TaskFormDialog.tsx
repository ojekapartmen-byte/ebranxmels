import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Task, TaskCategory, TaskPriority, TaskStatus, TaskAttachment } from "@/types/dashboard";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { uploadTaskFile, uploadTaskCover } from "@/hooks/useTaskMutations";
import { Paperclip, Link, Image, X, Loader2, FileText } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export type TaskFormValues = {
  title: string;
  description: string;
  category: TaskCategory;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  dueDate: string;
  tags: string;
  linkUrl: string;
  coverImageUrl: string;
  attachments: TaskAttachment[];
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSubmit: (values: TaskFormValues) => void;
  task?: Task | null;
  isLoading?: boolean;
}

const TEMP_TASK_ID = "temp-" + Math.random().toString(36).slice(2);

export function TaskFormDialog({ open, onOpenChange, onSubmit, task, isLoading }: Props) {
  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<TaskFormValues>({
    defaultValues: {
      title: "",
      description: "",
      category: "design",
      status: "todo",
      priority: "medium",
      assignee: "",
      dueDate: "",
      tags: "",
      linkUrl: "",
      coverImageUrl: "",
      attachments: [],
    },
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  const watchedAttachments = watch("attachments");
  const watchedCoverUrl = watch("coverImageUrl");

  useEffect(() => {
    if (task) {
      reset({
        title: task.title,
        description: task.description,
        category: task.category,
        status: task.status,
        priority: task.priority,
        assignee: task.assignee,
        dueDate: task.dueDate,
        tags: task.tags.join(", "),
        linkUrl: task.linkUrl || "",
        coverImageUrl: task.coverImageUrl || "",
        attachments: task.attachments || [],
      });
    } else {
      reset({
        title: "",
        description: "",
        category: "design",
        status: "todo",
        priority: "medium",
        assignee: "",
        dueDate: "",
        tags: "",
        linkUrl: "",
        coverImageUrl: "",
        attachments: [],
      });
    }
  }, [task, open, reset]);

  const taskId = task?.id || TEMP_TASK_ID;
  const isEdit = !!task;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingFile(true);
    try {
      const newAttachments: TaskAttachment[] = [];
      for (const file of Array.from(files)) {
        const attachment = await uploadTaskFile(file, taskId);
        newAttachments.push(attachment);
      }
      setValue("attachments", [...(watchedAttachments || []), ...newAttachments]);
      toast({ title: "Files attached", description: `${newAttachments.length} file(s) uploaded.` });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadTaskCover(file, taskId);
      setValue("coverImageUrl", url);
      toast({ title: "Cover uploaded", description: "Cover image set." });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  const removeAttachment = (index: number) => {
    const updated = [...(watchedAttachments || [])];
    updated.splice(index, 1);
    setValue("attachments", updated);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {isEdit ? "Edit Task" : "New Task"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">

          {/* Cover Image Preview */}
          {watchedCoverUrl && (
            <div className="relative rounded-lg overflow-hidden border border-border h-32">
              <img src={watchedCoverUrl} alt="Cover" className="w-full h-full object-cover" />
              <Button
                type="button"
                size="icon"
                variant="destructive"
                className="absolute top-2 right-2 h-6 w-6"
                onClick={() => setValue("coverImageUrl", "")}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}

          {/* Title */}
          <div className="space-y-1.5">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              placeholder="Task title"
              {...register("title", { required: true })}
              className={errors.title ? "border-destructive" : ""}
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Describe the task..."
              rows={3}
              {...register("description")}
            />
          </div>

          {/* Row: Category + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={watch("category")}
                onValueChange={(v) => setValue("category", v as TaskCategory)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="design">Design</SelectItem>
                  <SelectItem value="development">Development</SelectItem>
                  <SelectItem value="security">Security</SelectItem>
                  <SelectItem value="seo">SEO</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={watch("priority")}
                onValueChange={(v) => setValue("priority", v as TaskPriority)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Row: Status + Assignee */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={watch("status")}
                onValueChange={(v) => setValue("status", v as TaskStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assignee">Assignee</Label>
              <Input
                id="assignee"
                placeholder="Name"
                {...register("assignee")}
              />
            </div>
          </div>

          {/* Row: Due Date + Tags */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="dueDate">Due Date</Label>
              <Input id="dueDate" type="date" {...register("dueDate")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tags">Tags</Label>
              <Input
                id="tags"
                placeholder="ui, api, …"
                {...register("tags")}
              />
              <p className="text-[10px] text-muted-foreground">Comma-separated</p>
            </div>
          </div>

          {/* Link URL */}
          <div className="space-y-1.5">
            <Label htmlFor="linkUrl" className="flex items-center gap-1.5">
              <Link className="h-3.5 w-3.5" /> External Link
            </Label>
            <Input
              id="linkUrl"
              type="url"
              placeholder="https://..."
              {...register("linkUrl")}
            />
          </div>

          {/* Cover Image Upload */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Image className="h-3.5 w-3.5" /> Cover Image
            </Label>
            <div className="flex gap-2">
              <Input
                placeholder="https://... or upload below"
                {...register("coverImageUrl")}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadingCover}
                onClick={() => coverInputRef.current?.click()}
                className="shrink-0"
              >
                {uploadingCover ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Image className="h-3.5 w-3.5" />}
                Upload
              </Button>
            </div>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleCoverUpload}
            />
          </div>

          {/* File Attachments */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Paperclip className="h-3.5 w-3.5" /> Attachments
            </Label>

            {/* Attachment list */}
            {watchedAttachments && watchedAttachments.length > 0 && (
              <div className="space-y-1.5 rounded-md border border-border p-2">
                {watchedAttachments.map((att, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-foreground group/att">
                    <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <a
                      href={att.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 truncate hover:underline text-primary"
                    >
                      {att.name}
                    </a>
                    <span className="text-muted-foreground shrink-0">{formatBytes(att.size)}</span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-5 w-5 opacity-0 group-hover/att:opacity-100 text-destructive hover:text-destructive"
                      onClick={() => removeAttachment(idx)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploadingFile}
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-dashed"
            >
              {uploadingFile
                ? <><Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> Uploading…</>
                : <><Paperclip className="h-3.5 w-3.5 mr-1.5" /> Attach Files</>
              }
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileUpload}
            />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || uploadingFile || uploadingCover}>
              {isLoading ? "Saving…" : isEdit ? "Save Changes" : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
