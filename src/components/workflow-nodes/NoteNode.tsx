import { memo, useCallback, useEffect, useRef, useState } from "react";
import { NodeProps, useReactFlow } from "@xyflow/react";
import { cn } from "@/lib/utils";
import { trashIcon } from "@/utils/logoUtils";
import { Check } from "lucide-react";

export interface NoteNodeData extends Record<string, unknown> {
  title?: string;
  content?: string;
  bgcolor?: string;
  color?: string;
  width?: number | string;
  height?: number | string;
  noteId?: string;
}

export interface NoteNodeProps extends NodeProps {
  data: NoteNodeData;
  activeNoteId?: string | null;
  setActiveNoteId?: (id: string | null) => void;
  onNoteUpdate?: (
    noteId: string,
    position: { x: number; y: number },
    content?: string
  ) => Promise<void>;
  onNoteDelete?: (noteId: string) => Promise<void>;
}

const NoteNode = memo(
  ({
    data,
    id,
    selected,
    position: positionProp,
    activeNoteId,
    setActiveNoteId,
    onNoteUpdate,
    onNoteDelete,
  }: NoteNodeProps) => {
    const { getNode } = useReactFlow();

    const isEditing = activeNoteId === id;

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const noteContainerRef = useRef<HTMLDivElement>(null);

    const [editingContent, setEditingContent] = useState(data.content || "");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
      setEditingContent(data.content || "");
    }, [data.content]);

    useEffect(() => {
      if (isEditing && textareaRef.current) {
        textareaRef.current.focus();
        const len = textareaRef.current.value.length;
        textareaRef.current.setSelectionRange(len, len);
      }
    }, [isEditing]);

    const getCurrentPosition = useCallback(() => {
      const node = getNode(id);
      return node?.position ?? positionProp ?? { x: 0, y: 0 };
    }, [getNode, id, positionProp]);

    /** ✅ Save ONLY via button / shortcut */
    const handleSave = useCallback(async () => {
      if (!onNoteUpdate || !data.noteId) return;

      setIsSaving(true);

      try {
        await onNoteUpdate(
          data.noteId,
          getCurrentPosition(),
          editingContent
        );
        setActiveNoteId?.(null);
      } catch (err) {
        console.error("Failed to update note:", err);
      } finally {
        setIsSaving(false);
      }
    }, [
      onNoteUpdate,
      data.noteId,
      editingContent,
      getCurrentPosition,
      setActiveNoteId,
    ]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditingContent(data.content || "");
        setActiveNoteId?.(null);
      }

      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleSave();
      }
    };

    const handleDelete = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onNoteDelete && data.noteId) {
        onNoteDelete(data.noteId);
      }
    };

    const parseSize = (v: any, d: number) =>
      typeof v === "number" ? v : parseInt(v || "", 10) || d;

    const width = parseSize(data.width, 140);
    const height = parseSize(data.height, 80);

    return (
      <div
        ref={noteContainerRef}
        className={cn(
          "rounded-lg shadow-md border group transition-all duration-150",
          "hover:shadow-lg",
          (isEditing || selected) && "shadow-xl"
        )}
        style={{
          width,
          height,
          maxHeight: height,
          backgroundColor: isEditing ? "#94D29E" : data.bgcolor ?? "#F8F8F8",
          color: data.color ?? "#111",
          cursor: "grab",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          border: isEditing
            ? "2px solid rgba(59,130,246,0.8)"
            : "1px solid rgba(0,0,0,0.1)",
        }}
      >
        {/* Header */}
        <div className="px-3 py-2 border-b border-black/10 text-sm font-semibold flex justify-between items-center">
          <span>{data.title || "Untitled"}</span>

          <div className="flex items-center gap-1">
            {isEditing && (
              <button
                onClick={handleSave}
                disabled={isSaving}
                title="Save note"
                className="p-1 rounded hover:bg-black/10 disabled:opacity-50"
              >
                <Check className="w-4 h-4 text-green-600" />
              </button>
            )}

            {onNoteDelete && data.noteId && (
              <button
                onClick={handleDelete}
                className="p-1 rounded hover:bg-black/10"
                title="Delete note"
              >
                <img src={trashIcon()} className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {isEditing ? (
          <textarea
            ref={textareaRef}
            value={editingContent}
            onChange={(e) => setEditingContent(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 p-2 text-xs resize-none outline-none bg-transparent"
          />
        ) : (
          <div className="p-3 text-xs overflow-y-auto">
            {data.content || ""}
          </div>
        )}
      </div>
    );
  }
);

NoteNode.displayName = "NoteNode";
export default NoteNode;
