import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ChevronRight,
  ChevronDown,
  Clock,
  Play,
  Zap,
  Database,
  Code,
  Globe,
  FileText,
  Settings,
  GitBranch,
  ArrowRight,
  Loader2,
  Bot,
  Repeat,
  MessageSquare,
  Sliders,
  Copy,
  Maximize2,
  X,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import {
  WorkflowLog,
  WorkflowLogEvent,
  WorkflowEventDetail,
} from "@/types/workflow";
import { fetchWorkflowEventDetail } from "@/services/workflowLogsService";
import { useToast } from "@/hooks/use-toast";

interface WorkflowLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  logs: WorkflowLog[] | null;
  conversationId: string;
}

interface FullScreenData {
  key: string;
  value: any;
}

// Node type icons and colors
const nodeTypeIcons: {
  [key: string]: { icon: React.ReactNode; color: string; bgColor: string };
} = {
  Entry: {
    icon: <Play className="w-4 h-4" />,
    color: "text-green-600",
    bgColor: "bg-green-100 dark:bg-green-900/20",
  },
  Text: {
    icon: <FileText className="w-4 h-4" />,
    color: "text-blue-600",
    bgColor: "bg-blue-100 dark:bg-blue-900/20",
  },
  API: {
    icon: <Globe className="w-4 h-4" />,
    color: "text-purple-600",
    bgColor: "bg-purple-100 dark:bg-purple-900/20",
  },
  Switch: {
    icon: <GitBranch className="w-4 h-4" />,
    color: "text-orange-600",
    bgColor: "bg-orange-100 dark:bg-orange-900/20",
  },
  ToJson: {
    icon: <Code className="w-4 h-4" />,
    color: "text-indigo-600",
    bgColor: "bg-indigo-100 dark:bg-indigo-900/20",
  },
  "Chat Parameters": {
    icon: <Settings className="w-4 h-4" />,
    color: "text-gray-600",
    bgColor: "bg-gray-100 dark:bg-gray-900/20",
  },
  LLM: {
    icon: <Bot className="w-4 h-4" />,
    color: "text-emerald-600",
    bgColor: "bg-emerald-100 dark:bg-emerald-900/20",
  },
  Iterator: {
    icon: <Repeat className="w-4 h-4" />,
    color: "text-cyan-600",
    bgColor: "bg-cyan-100 dark:bg-cyan-900/20",
  },
  Response: {
    icon: <MessageSquare className="w-4 h-4" />,
    color: "text-pink-600",
    bgColor: "bg-pink-100 dark:bg-pink-900/20",
  },
  Parameter: {
    icon: <Sliders className="w-4 h-4" />,
    color: "text-amber-600",
    bgColor: "bg-amber-100 dark:bg-amber-900/20",
  },
  default: {
    icon: <Database className="w-4 h-4" />,
    color: "text-gray-600",
    bgColor: "bg-gray-100 dark:bg-gray-900/20",
  },
};

const WorkflowLogsModal: React.FC<WorkflowLogsModalProps> = ({
  isOpen,
  onClose,
  logs,
  conversationId,
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === "dark";
  const { toast } = useToast();
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set());
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [eventDetails, setEventDetails] = useState<
    Map<string, WorkflowEventDetail>
  >(new Map());
  const [loadingEvents, setLoadingEvents] = useState<Set<string>>(new Set());
  const [fullScreenData, setFullScreenData] = useState<FullScreenData | null>(
    null
  );
  const [isFullScreenOpen, setIsFullScreenOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"tree" | "raw">("tree");

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  };

  const toggleEventExpansion = async (
    eventId: string,
    workflowId: string,
    logId: string
  ) => {
    if (expandedEvents.has(eventId)) {
      setExpandedEvents((prev) => {
        const newSet = new Set(prev);
        newSet.delete(eventId);
        return newSet;
      });
    } else {
      setExpandedEvents((prev) => new Set(prev).add(eventId));

      if (!eventDetails.has(eventId)) {
        setLoadingEvents((prev) => new Set(prev).add(eventId));
        try {
          const detail = await fetchWorkflowEventDetail(
            workflowId,
            logId,
            eventId
          );
          setEventDetails((prev) => new Map(prev).set(eventId, detail));
        } catch (error) {
          toast({
            title: "Error",
            description: "Failed to load event details",
            variant: "destructive",
          });
        } finally {
          setLoadingEvents((prev) => {
            const newSet = new Set(prev);
            newSet.delete(eventId);
            return newSet;
          });
        }
      }
    }
  };

  const renderEventData = (data: any, depth: number = 0) => {
    if (!data || typeof data !== "object") {
      return <span className="text-muted-foreground">{String(data)}</span>;
    }

    const entries = Object.entries(data);

    return (
      <div className="space-y-2">
        {entries.map(([key, value]) => {
          const expandedKey = `${key}_${depth}`;
          const isExpandable = typeof value === "object" && value !== null;
          const isExpanded = expandedKeys.has(expandedKey);

          // Accent for top-level, subtle for nested
          const containerClass =
            depth === 0
              ? "relative group border-2 border-blue-600 p-[10px] rounded-xl bg-background/90 shadow-lg transition-all duration-300"
              : "relative group rounded-lg bg-background/70 shadow-sm transition-all duration-300";

          return (
            <div
              key={key}
              className={containerClass}
              style={{ marginLeft: depth * 24 }}
            >
              {/* Tree vertical line for nested */}
              {depth > 0 && (
                <span className="absolute left-[-12px] top-0 h-full border-l-2 border-blue-300/40"></span>
              )}

              <div className="flex items-center py-2 px-4">
                {isExpandable && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mr-2 h-7 w-7 flex items-center justify-center transition-transform duration-300"
                    onClick={() => {
                      if (isExpanded) {
                        setExpandedKeys((prev) => {
                          const newSet = new Set(prev);
                          newSet.delete(expandedKey);
                          return newSet;
                        });
                      } else {
                        setExpandedKeys((prev) =>
                          new Set(prev).add(expandedKey)
                        );
                      }
                    }}
                    aria-label={isExpanded ? "Collapse" : "Expand"}
                  >
                    <span
                      className={
                        isExpanded
                          ? "rotate-90 transition-transform duration-300"
                          : "transition-transform duration-300"
                      }
                    >
                      <ChevronRight className="w-5 h-5" />
                    </span>
                  </Button>
                )}
                <span className={`font-bold ${depth === 0 ? "text-[16px]" : "text-[14px]"}  text-foreground`}>{key}</span>
                {isExpandable && (
                  <span className="ml-2 text-xs text-muted-foreground font-mono px-2 py-1 rounded bg-background/60 border border-muted/30">
                    {Array.isArray(value)
                      ? `Array(${value.length})`
                      : `Object(${Object.keys(value).length})`}
                  </span>
                )}
                <div className="flex-1" />
                {depth === 0 && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        const jsonStr = JSON.stringify(value, null, 2);
                        navigator.clipboard.writeText(jsonStr);
                        toast({
                          title: "Copied!",
                          description: `${key} copied to clipboard`,
                        });
                      }}
                      aria-label="Copy"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        setFullScreenData({ key, value });
                        setIsFullScreenOpen(true);
                      }}
                      aria-label="Full Screen"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>

              {/* Animated children with fixed height and scroll */}
              <div
                className={`overflow-hidden transition-all duration-300`}
                style={{
                  maxHeight: isExpanded ? 1000 : 0, // fixed height for scroll
                  opacity: isExpanded ? 1 : 0,
                  marginTop: isExpanded ? 8 : 0,
                }}
              >
                {isExpandable && isExpanded && (
                  <div
                    className={
                      depth === 0
                        ? "border-t-2 border-blue-200 pt-3 pb-3 overflow-auto max-h-[350px] scrollbar-modern"
                        : "pt-2 "
                    }
                  >
                    {depth < 3 ? (
                      renderEventData(value, depth + 1)
                    ) : (
                      <div className="ml-6 text-sm text-muted-foreground">
                        Max depth reached. Use "Full Screen" to view complete
                        data.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Leaf value */}
              {!isExpandable && (
                <div className="ml-8 mt-1 text-base">
                  {typeof value === "string" && value.startsWith("http") ? (
                    <a
                      href={value}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {value}
                    </a>
                  ) : (
                    <span className="font-mono bg-muted px-2 py-1 rounded">
                      {String(value)}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderRawJson = (data: any) => {
    const jsonString = JSON.stringify(data, null, 2);

    return (
      <div className="relative">
        <div className="absolute top-2 right-2">
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => {
              navigator.clipboard.writeText(jsonString);
              toast({
                title: "Copied!",
                description: "JSON copied to clipboard",
              });
            }}
          >
            <Copy className="w-3 h-3 mr-1" />
            Copy
          </Button>
        </div>

        <pre className="text-sm bg-muted/50 p-4 rounded-lg overflow-auto max-h-96 border json-viewer scrollbar-modern">
          <code className="whitespace-pre-wrap break-words">{jsonString}</code>
        </pre>
      </div>
    );
  };

  if (!logs) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-muted-foreground" />
              <span>No Workflow Used</span>
            </DialogTitle>
          </DialogHeader>
          <div className="text-center py-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <Zap className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">
              This message was processed using the backend AI engine.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-6xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-blue-600" />
              <span>Workflow: {logs[0]?.workflow_name || "Unknown"}</span>
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="h-[70vh] pr-4 scrollbar-modern">
            <div className="space-y-4">
              {logs.map((log) => (
                <div key={log.id} className="space-y-3">
                  {/* Chat Parameters Row */}
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center node-icon ${nodeTypeIcons["Chat Parameters"]?.bgColor}`}
                      >
                        <span
                          className={nodeTypeIcons["Chat Parameters"]?.color}
                        >
                          {nodeTypeIcons["Chat Parameters"]?.icon}
                        </span>
                      </div>
                      <span className="font-medium">Chat Parameters:</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-muted-foreground">
                        {formatTimestamp(log.created_at)}
                      </span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </div>

                  {/* Events List */}
                  <div className="space-y-2">
                    {log.events.map((event) => (
                      <div
                        key={event.id}
                        className="border rounded-lg overflow-hidden"
                      >
                        {/* Event Header */}
                        <div
                          className="flex items-center justify-between p-3 hover:bg-muted/50 cursor-pointer transition-colors"
                          onClick={() =>
                            toggleEventExpansion(
                              event.id,
                              log.workflow_id,
                              log.id
                            )
                          }
                        >
                          <div className="flex items-center space-x-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center node-icon ${nodeTypeIcons[event.node_type]?.bgColor ||
                                nodeTypeIcons.default.bgColor
                                }`}
                            >
                              <span
                                className={
                                  nodeTypeIcons[event.node_type]?.color ||
                                  nodeTypeIcons.default.color
                                }
                              >
                                {nodeTypeIcons[event.node_type]?.icon ||
                                  nodeTypeIcons.default.icon}
                              </span>
                            </div>
                            <div>
                              <div className="font-medium">
                                {event.node_type}:{" "}
                                {event.node_label || event.node_type}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {event.event}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-muted-foreground">
                              {formatTimestamp(event.created_at)}
                            </span>
                            {expandedEvents.has(event.id) ? (
                              <ChevronDown className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-muted-foreground" />
                            )}
                          </div>
                        </div>

                        {/* Event Details */}
                        {expandedEvents.has(event.id) && (
                          <div className="border-t bg-muted/30 p-4">
                            {loadingEvents.has(event.id) ? (
                              <div className="flex items-center justify-center py-4">
                                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                                <span className="ml-2 text-sm text-muted-foreground">
                                  Loading details...
                                </span>
                              </div>
                            ) : eventDetails.has(event.id) ? (
                              <div className="space-y-4">
                                {/* View Mode Toggle */}
                                <div className="flex items-center space-x-2">
                                  <Button
                                    variant={
                                      viewMode === "tree"
                                        ? "default"
                                        : "outline"
                                    }
                                    size="sm"
                                    onClick={() => setViewMode("tree")}
                                  >
                                    Tree View
                                  </Button>
                                  <Button
                                    variant={
                                      viewMode === "raw" ? "default" : "outline"
                                    }
                                    size="sm"
                                    onClick={() => setViewMode("raw")}
                                  >
                                    Raw JSON
                                  </Button>
                                </div>

                                {/* Data Display */}
                                {viewMode === "tree" ? (
                                  <div className="space-y-3">
                                    {renderEventData(
                                      eventDetails.get(event.id)?.event.data
                                    )}
                                  </div>
                                ) : (
                                  renderRawJson(
                                    eventDetails.get(event.id)?.event.data
                                  )
                                )}
                              </div>
                            ) : (
                              <div className="text-sm text-muted-foreground">
                                No additional data available
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Full Screen JSON Viewer */}
      <Dialog open={isFullScreenOpen} onOpenChange={setIsFullScreenOpen}>
        <DialogContent className="max-w-[95vw] max-h-[95vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Full Screen: {fullScreenData?.key}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsFullScreenOpen(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 min-h-0">
            <ScrollArea className="h-[70vh] scrollbar-modern">
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <Button
                      variant={viewMode === "tree" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setViewMode("tree")}
                    >
                      Tree View
                    </Button>
                    <Button
                      variant={viewMode === "raw" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setViewMode("raw")}
                    >
                      Raw JSON
                    </Button>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const jsonStr = JSON.stringify(
                        fullScreenData?.value,
                        null,
                        2
                      );
                      navigator.clipboard.writeText(jsonStr);
                      toast({
                        title: "Copied!",
                        description: "Data copied to clipboard",
                      });
                    }}
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copy All
                  </Button>
                </div>

                {viewMode === "tree" ? (
                  <div className="space-y-3">
                    {renderEventData(fullScreenData?.value, 0)}
                  </div>
                ) : (
                  renderRawJson(fullScreenData?.value)
                )}
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default WorkflowLogsModal;
