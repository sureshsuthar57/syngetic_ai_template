// WorkFlowNotes.tsx
import React, { useMemo, useState, useCallback } from "react";
import { flushSync } from "react-dom";
import { useReactFlow } from "@xyflow/react";
import { cn } from "@/lib/utils";
import { trashIcon } from "@/utils/logoUtils";

type Note = {
  id: string;
  title?: string;
  content?: string;
  node_id?: string | null;
  data?: {
    x?: number;
    y?: number;
    position?: {
      x: number;
      y: number;
    };
    bgcolor?: string;
    color?: string;
    width?: number | string;
    height?: number | string;
  };
};

type WorkFlowNotesProps = {
  notes?: Note[];
  nodes?: any[];
  workflowId?: string;
  onNoteUpdate?: (
    noteId: string,
    position: { x: number; y: number },
    content?: string
  ) => Promise<void>;
  onNoteDelete?: (noteId: string) => Promise<void>;
  clearActiveNoteRef?: React.MutableRefObject<(() => void) | null>;
};

const WorkFlowNotes: React.FC<WorkFlowNotesProps> = ({
  notes = [],
  nodes = [],
  workflowId,
  onNoteUpdate,
  onNoteDelete,
  clearActiveNoteRef,
}) => {
  const { flowToScreenPosition, screenToFlowPosition, getViewport } = useReactFlow();
  const [draggingNoteId, setDraggingNoteId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number } | null>(
    null
  );
  const [notePositions, setNotePositions] = useState<
    Map<string, { x: number; y: number }>
  >(new Map());
  const [dragUpdateCounter, setDragUpdateCounter] = useState(0);
  // Track viewport changes to force re-renders when panning/zooming
  const [viewportUpdateCounter, setViewportUpdateCounter] = useState(0);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState<string>("");
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  // Active note highlight
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [activeNoteContent, setActiveNoteContent] = useState<string>("");

  // NEW: wrapper ref for click outside detection
  const notesContainerRef = React.useRef<HTMLDivElement>(null);

  const nodeMap = useMemo(() => {
    const m = new Map<string, any>();
    (nodes || []).forEach((n: any) => m.set(n.id, n));
    return m;
  }, [nodes]);

  React.useEffect(() => {
    if (draggingNoteId) return;
    setNotePositions((prev) => {
      const next = new Map(prev);
      notes.forEach((note) => {
        if (note.data?.position?.x != null && note.data?.position?.y != null) {
          next.set(note.id, {
            x: note.data.position.x,
            y: note.data.position.y,
          });
        } else if (note.data?.x != null && note.data?.y != null) {
          next.set(note.id, {
            x: note.data.x,
            y: note.data.y,
          });
        } else if (note.node_id) {
          const node = nodeMap.get(note.node_id);
          if (node && typeof node.position?.x === "number") {
            next.set(note.id, {
              x: node.position.x,
              y: node.position.y,
            });
          }
        }
      });
      return next;
    });
  }, [notes, nodeMap, draggingNoteId]);

  const handleMouseDown = useCallback(
    (
      e: React.MouseEvent,
      noteId: string,
      currentWorldPos: { x: number; y: number }
    ) => {
      e.preventDefault();
      e.stopPropagation();

      if (draggingNoteId) return;

      const reactFlowWrapper = document.querySelector(".react-flow");
      if (!reactFlowWrapper) return;

      const rect = reactFlowWrapper.getBoundingClientRect();
      const screenPos = flowToScreenPosition(currentWorldPos);
      if (!screenPos) return;

      const offset = {
        x: e.clientX - rect.left - screenPos.x,
        y: e.clientY - rect.top - screenPos.y,
      };

      flushSync(() => {
        setNotePositions((prev) => {
          const next = new Map(prev);
          next.set(noteId, currentWorldPos);
          return next;
        });
        setDraggingNoteId(noteId);
        setDragOffset(offset);
        setDragUpdateCounter((c) => c + 1);
      });
    },
    [flowToScreenPosition, draggingNoteId]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!draggingNoteId || !dragOffset) return;

      const reactFlowWrapper = document.querySelector(".react-flow");
      if (!reactFlowWrapper) return;

      const rect = reactFlowWrapper.getBoundingClientRect();
      const screenX = e.clientX - rect.left - dragOffset.x;
      const screenY = e.clientY - rect.top - dragOffset.y;

      const flowPos = screenToFlowPosition({
        x: screenX,
        y: screenY,
      });

      if (flowPos) {
        setNotePositions((prev) => {
          const next = new Map(prev);
          next.set(draggingNoteId, { x: flowPos.x, y: flowPos.y });
          return next;
        });
        setDragUpdateCounter((c) => c + 1);
      }
    },
    [draggingNoteId, dragOffset, screenToFlowPosition]
  );

  const handleMouseUp = useCallback(async () => {
    if (!draggingNoteId) {
      setDraggingNoteId(null);
      setDragOffset(null);
      return;
    }
    const position = notePositions.get(draggingNoteId);
    const noteIdToUpdate = draggingNoteId;
    setDraggingNoteId(null);
    setDragOffset(null);
    setDragUpdateCounter(0);
    if (position && onNoteUpdate) {
      if (window.requestIdleCallback) {
        requestIdleCallback(
          async () => {
            try {
              await onNoteUpdate(noteIdToUpdate, position);
            } catch (error) {
              console.error("Failed to update note position:", error);
            }
          },
          { timeout: 1000 }
        );
      } else {
        setTimeout(async () => {
          try {
            await onNoteUpdate(noteIdToUpdate, position);
          } catch (error) {
            console.error("Failed to update note position:", error);
          }
        }, 100);
      }
    }
  }, [draggingNoteId, notePositions, onNoteUpdate]);

  const handleDoubleClick = useCallback(
    async (e: React.MouseEvent, noteId: string, currentContent: string) => {
      e.preventDefault();
      e.stopPropagation();

      if (draggingNoteId) return;

      // Toggle active note - if already active, deactivate it
      const prevActiveNoteId = activeNoteId;
      if (prevActiveNoteId === noteId) {
        // If clicking the same note, save and deactivate it
        if (onNoteUpdate) {
          const note = notes.find((n) => n.id === noteId);
          if (note) {
            const position =
              notePositions.get(noteId) ||
              (note.data?.position
                ? { x: note.data.position.x, y: note.data.position.y }
                : null) ||
              (note.data?.x != null && note.data?.y != null
                ? { x: note.data.x, y: note.data.y }
                : null);

            if (position) {
              try {
                await onNoteUpdate(noteId, position, activeNoteContent);
              } catch (error) {
                console.error("Failed to update note content:", error);
              }
            }
          }
        }
        setActiveNoteId(null);
      } else {
        // Activate this note
        setActiveNoteContent(currentContent || "");
        setActiveNoteId(noteId);
      }

      setEditingNoteId(noteId);
      setEditingContent(currentContent || "");
    },
    [
      draggingNoteId,
      activeNoteId,
      activeNoteContent,
      notes,
      notePositions,
      onNoteUpdate,
    ]
  );

  const handleSaveEdit = useCallback(async () => {
    if (!editingNoteId || !onNoteUpdate) return;

    const note = notes.find((n) => n.id === editingNoteId);
    if (!note) return;

    const position =
      notePositions.get(editingNoteId) ||
      (note.data?.position
        ? { x: note.data.position.x, y: note.data.position.y }
        : null) ||
      (note.data?.x != null && note.data?.y != null
        ? { x: note.data.x, y: note.data.y }
        : null);

    if (position) {
      const noteIdToSave = editingNoteId;
      const contentToSave = editingContent;
      setEditingNoteId(null);
      setEditingContent("");

      try {
        await onNoteUpdate(noteIdToSave, position, contentToSave);
      } catch (error) {
        console.error("Failed to update note content:", error);
        setEditingNoteId(noteIdToSave);
        setEditingContent(contentToSave);
      }
    } else {
      setEditingNoteId(null);
      setEditingContent("");
    }
  }, [editingNoteId, editingContent, notes, notePositions, onNoteUpdate]);

  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        editingNoteId &&
        textareaRef.current &&
        !textareaRef.current.contains(e.target as Node)
      ) {
        handleSaveEdit();
      }
    };

    if (editingNoteId) {
      setTimeout(() => {
        document.addEventListener("mousedown", handleClickOutside);
      }, 0);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [editingNoteId, handleSaveEdit]);

  React.useEffect(() => {
    if (editingNoteId && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [editingNoteId]);

  React.useEffect(() => {
    if (draggingNoteId) {
      document.addEventListener("mousemove", handleMouseMove, {
        passive: true,
      });
      document.addEventListener("mouseup", handleMouseUp, { passive: true });
      return () => {
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [draggingNoteId, handleMouseMove, handleMouseUp]);

  // Save active note content when it becomes inactive
  const saveActiveNote = useCallback(async () => {
    if (!activeNoteId || !onNoteUpdate) return;

    const note = notes.find((n) => n.id === activeNoteId);
    if (!note) return;

    const position =
      notePositions.get(activeNoteId) ||
      (note.data?.position
        ? { x: note.data.position.x, y: note.data.position.y }
        : null) ||
      (note.data?.x != null && note.data?.y != null
        ? { x: note.data.x, y: note.data.y }
        : null);

    if (position) {
      try {
        await onNoteUpdate(activeNoteId, position, activeNoteContent);
      } catch (error) {
        console.error("Failed to update note content:", error);
      }
    }
  }, [activeNoteId, activeNoteContent, notes, notePositions, onNoteUpdate]);

  // Initialize activeNoteContent when a note becomes active
  React.useEffect(() => {
    if (activeNoteId) {
      const note = notes.find((n) => n.id === activeNoteId);
      if (note) {
        setActiveNoteContent(note.content || "");
      }
    }
  }, [activeNoteId, notes]);

  // 🔥 NEW EFFECT – click outside notes to deactivate activeNoteId
  React.useEffect(() => {
    const handleOutside = async (e: MouseEvent) => {
      if (!activeNoteId) return;

      if (
        notesContainerRef.current &&
        notesContainerRef.current.contains(e.target as Node)
      ) {
        return;
      }

      // Save content before deactivating
      await saveActiveNote();
      setActiveNoteId(null);
    };

    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [activeNoteId, saveActiveNote]);

  // Expose clearActiveNote function to parent via ref
  React.useEffect(() => {
    if (clearActiveNoteRef) {
      clearActiveNoteRef.current = async () => {
        // Save content before clearing
        await saveActiveNote();
        setActiveNoteId(null);
      };
    }
    return () => {
      if (clearActiveNoteRef) {
        clearActiveNoteRef.current = null;
      }
    };
  }, [clearActiveNoteRef, saveActiveNote]);

  // Track viewport changes to force re-renders when panning/zooming
  // This ensures notes update their positions and scale in real-time
  React.useEffect(() => {
    let rafId: number;
    let lastViewport: { x: number; y: number; zoom: number } | null = null;
    let isActive = true;

    const checkViewport = () => {
      if (!isActive) return;
      
      try {
        const viewport = getViewport();
        if (viewport) {
          const { x, y, zoom } = viewport;
          // Use a small threshold to avoid unnecessary updates due to floating point precision
          const threshold = 0.001;
          if (
            !lastViewport ||
            Math.abs(lastViewport.x - x) > threshold ||
            Math.abs(lastViewport.y - y) > threshold ||
            Math.abs(lastViewport.zoom - zoom) > threshold
          ) {
            lastViewport = { x, y, zoom };
            setViewportUpdateCounter((prev) => prev + 1);
          }
        }
      } catch (err) {
        // Ignore errors during viewport access
      }
      rafId = requestAnimationFrame(checkViewport);
    };

    rafId = requestAnimationFrame(checkViewport);
    return () => {
      isActive = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [getViewport]);

  // Get current viewport for zoom scaling
  const viewport = React.useMemo(() => {
    try {
      return getViewport();
    } catch (err) {
      return { x: 0, y: 0, zoom: 1 };
    }
  }, [getViewport, viewportUpdateCounter]);

  const zoom = viewport?.zoom ?? 1;

  if (!notes || notes.length === 0) return null;

  return (
    <div
      ref={notesContainerRef}
      className="absolute inset-0 pointer-events-none"
      style={{ zIndex: 10 }}
    >
      {notes?.map((note) => {
        const isCurrentlyDragging = draggingNoteId === note.id;
        let worldPos: { x: number; y: number } | null = null;

        if (isCurrentlyDragging) {
          worldPos = notePositions.get(note.id) || null;

          if (!worldPos) {
            if (
              note.data?.position?.x != null &&
              note.data?.position?.y != null
            ) {
              worldPos = { x: note.data.position.x, y: note.data.position.y };
            } else if (note.data?.x != null && note.data?.y != null) {
              worldPos = { x: note.data.x, y: note.data.y };
            }
          }
        } else {
          if (
            note.data?.position?.x != null &&
            note.data?.position?.y != null
          ) {
            worldPos = { x: note.data.position.x, y: note.data.position.y };
          } else if (note.data?.x != null && note.data?.y != null) {
            worldPos = { x: note.data.x, y: note.data.y };
          } else if (note.node_id) {
            const node = nodeMap.get(note.node_id);
            if (node && typeof node.position?.x === "number") {
              worldPos = { x: node.position.x, y: node.position.y };
            }
          }
        }

        if (!worldPos) {
          console.warn("[WorkFlowNotes] no position for note", note.id);
          return null;
        }

        let screen;
        try {
          screen = flowToScreenPosition(worldPos);
        } catch (err) {
          console.error(
            "[WorkFlowNotes] flowToScreenPosition() failed for note",
            note.id,
            err
          );
          return null;
        }

        if (
          !screen ||
          typeof screen.x !== "number" ||
          typeof screen.y !== "number"
        ) {
          console.warn(
            "[WorkFlowNotes] invalid screen coords",
            screen,
            note.id
          );
          return null;
        }

        const parseSize = (
          size: string | number | undefined,
          defaultVal: number
        ): number => {
          if (typeof size === "number") return size;
          if (typeof size === "string") {
            const parsed = parseInt(size.replace("px", ""), 10);
            return isNaN(parsed) ? defaultVal : parsed;
          }
          return defaultVal;
        };

        const width = parseSize(note.data?.width, 140);
        const height = parseSize(note.data?.height, 80);
        const isDragging = draggingNoteId === note.id;

        const isActive = activeNoteId === note.id;

        // Apply zoom scaling to notes, just like React Flow nodes
        // The position from flowToScreenPosition already accounts for zoom and pan,
        // so we scale the note to match the zoom level and ensure it stays aligned
        // Transform origin is set to match the translate offset for proper scaling
        const style: React.CSSProperties = {
          position: "absolute",
          left: `${screen.x}px`,
          top: `${screen.y}px`,
          width: `${width}px`,
          height: `${height}px`,
          maxHeight: `${height}px`,
          transform: `translate(-50%, 0) scale(${zoom})`,
          transformOrigin: "50% 0%",
          backgroundColor: isActive
            ? "#94D29E"
            : note.data?.bgcolor ?? "#F8F8F8",
          color: note.data?.color ?? "#111",
          pointerEvents: "auto",
          cursor: isDragging ? "grabbing" : "grab",
          opacity: isDragging ? 0.9 : 1,
          zIndex: isDragging ? 1000 : isActive ? 500 : 10,
          transition: isDragging ? "none" : "transform 0.15s ease, opacity 0.15s ease",
          willChange: isDragging ? "transform" : "auto",
          boxShadow: isActive ? "0 6px 20px rgba(0,0,0,0.18)" : undefined,
          border: isActive ? "2px solid rgba(59,130,246,0.8)" : undefined,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        };

        return (
          <div
            key={note.id}
            className={cn(
              "absolute rounded-lg shadow-md border group",
              "hover:shadow-lg select-none",
              !isDragging && "transition-all duration-150",
              isDragging && "shadow-xl"
            )}
            style={style}
            onMouseDown={(e) => handleMouseDown(e, note.id, worldPos!)}
            onDoubleClick={(e) =>
              handleDoubleClick(e, note.id, note.content ?? "")
            }
          >
            <div className="px-3 py-2 border-b border-black/10 font-semibold text-sm flex items-center justify-between">
              <span>{note?.title || "Untitled"}</span>
              {onNoteDelete && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onNoteDelete(note.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 p-1 "
                  title="Delete note"
                >
                  <img src={trashIcon()} alt="Trash" className="w-4 h-4" />
                </button>
              )}
            </div>
            {isActive ? (
              <div className="p-2 flex-1 overflow-hidden" style={{ minHeight: 0 }}>
                <textarea
                  className="workflow-note-textarea w-full resize-none outline-none text-xs rounded transition-all duration-200 focus:outline-none focus:ring-0 focus:border-0"
                  value={activeNoteContent}
                  onChange={(e) => {
                    e.stopPropagation();
                    setActiveNoteContent(e.target.value);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  style={{
                    fontFamily: "inherit",
                    backgroundColor: "transparent",
                    padding: "2px 2px",
                    color: note.data?.color ?? "#1e3a8a",
                    lineHeight: "1.6",
                    border: "none",
                    boxShadow: "none",
                    cursor: "text",
                    overflowY: "auto",
                    width: "100%",
                    height: "100%",
                    minHeight: 0,
                  }}
                  autoFocus
                />
              </div>
            ) : (
              <div
                className="workflow-note-textarea p-3 text-xs flex-1 overflow-y-auto"
                style={{
                  color: note.data?.color ?? "#111",
                  lineHeight: "1.6",
                  minHeight: 0,
                }}
              >
                {note.content || ""}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default WorkFlowNotes;
