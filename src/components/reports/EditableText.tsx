import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

interface EditableTextProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  multiline?: boolean;
  disabled?: boolean;
}

export function EditableText({
  value,
  onChange,
  className,
  placeholder = "Click to edit",
  multiline = false,
  disabled = false,
}: EditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const handleClick = () => {
    if (!disabled) {
      setEditing(true);
    }
  };

  const commit = () => {
    setEditing(false);
    if (draft.trim() !== value) {
      onChange(draft.trim() || value);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !multiline) {
      e.preventDefault();
      commit();
    }
    if (e.key === "Escape") {
      setDraft(value);
      setEditing(false);
    }
  };

  if (editing) {
    const sharedProps = {
      ref: inputRef as any,
      value: draft,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(e.target.value),
      onBlur: commit,
      onKeyDown: handleKeyDown,
      className: cn(
        "bg-transparent border-none outline-none ring-2 ring-primary/50 rounded px-2 -mx-2",
        className
      ),
      style: { width: "100%", boxSizing: "border-box" as const },
    };

    return multiline ? (
      <textarea {...sharedProps} rows={3} />
    ) : (
      <input type="text" {...sharedProps} />
    );
  }

  return (
    <span
      onClick={handleClick}
      className={cn(
        "cursor-text hover:bg-primary/10 rounded px-2 -mx-2 transition-colors",
        disabled && "cursor-default hover:bg-transparent",
        !value && "text-muted-foreground italic",
        className
      )}
    >
      {value || placeholder}
    </span>
  );
}

interface EditableNumberProps {
  value: number | string;
  onChange: (value: number) => void;
  className?: string;
  disabled?: boolean;
}

export function EditableNumber({ value, onChange, className, disabled = false }: EditableNumberProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    setEditing(false);
    const num = parseFloat(draft);
    if (!isNaN(num)) {
      onChange(num);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    }
    if (e.key === "Escape") {
      setDraft(String(value));
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        className={cn(
          "bg-transparent border-none outline-none ring-2 ring-primary/50 rounded px-2 -mx-2 text-center",
          className
        )}
        style={{ width: "100%" }}
      />
    );
  }

  return (
    <span
      onClick={() => !disabled && setEditing(true)}
      className={cn(
        "cursor-text hover:bg-primary/10 rounded px-2 -mx-2 transition-colors",
        disabled && "cursor-default hover:bg-transparent",
        className
      )}
    >
      {value}
    </span>
  );
}
