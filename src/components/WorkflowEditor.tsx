import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGlobalClipboard } from "@/contexts/GlobalClipboardContext";
import {
  Background,
  Connection,
  ConnectionMode,
  Controls,
  Edge,
  MiniMap,
  Node,
  NodeTypes,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useOnSelectionChange,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
// ... keep existing imports
import {
  ApiConnection,
  ApiNodeType,
  ApiWorkflowNode,
  WorkflowNodeData,
} from "@/types/workflow";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ClipboardCopy,
  ClipboardPaste,
  Cog,
  Database,
  Download,
  Edit,
  Edit3,
  Globe,
  Grid3X3,
  Hash,
  Key,
  Keyboard,
  Layout,
  List,
  MessageSquare,
  MousePointer,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  PlayCircle,
  Plus,
  Redo2,
  RefreshCw,
  Repeat,
  RotateCcw,
  Save as SaveIcon,
  Scissors,
  Search,
  Send,
  Trash2,
  Undo2,
  Workflow,
  X,
  Zap,
  Zap as ZapIcon,
  Minus,
  MoreHorizontal,
  LineChart,
  Square,
  Check,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Mic, MicOff } from "lucide-react";

// Import theme context and components

// Import utility function
import { cn } from "@/lib/utils";

// Import Turbo Flow components
import TurboNode from "./workflow-nodes/TurboNode";
import ChartNode from "./workflow-nodes/ChartNode";
import TurboEdge from "./workflow-nodes/TurboEdge";
import NoteNode from "./workflow-nodes/NoteNode";
import DebugPopup from "./DebugPopup";
import NodeEditor from "./NodeEditor";
import WebhookNodeProperties from "./workflow-nodes/WebhookNodeProperties";
import WorkflowAIChat from "./WorkflowAIChat";

import { autoLayout, getSmartAutoLayout } from "@/lib/layoutUtils";
import { useWorkflowAPI } from "@/services/workflowService";
import { useDashboardService, Agent } from "@/services/dashboardService";
import {
  useUndoRedo,
  snapshotInitialWorkflow,
  snapshotNodeAdded,
  snapshotNodeDeleted,
} from "@/hooks/useUndoRedo";
import { getUndoRedoProvider } from "@/config/undoRedoConfig";
import { useExternalApiService } from "@/services/useExternalApiService";
import {
  ApiConversation,
  ApiConversationWithMessages,
  ApiMessage,
  ChatResponse,
  ConversationListItem,
  SendMessageRequest,
} from "@/services/chatService";
import MessageContent from "./MessageContent";
import WorkflowLogsButton from "./WorkflowLogsButton";
import { useTheme } from "@/contexts/ThemeContext";
import { lineThickness } from "@/utils/common";

interface WorkflowEditorProps {
  workflowId: string;
  workflowName: string;
  workflowDescription?: string;
  agentId?: string;
  onBack: () => void;
  workflowAPI?: any; // Optional workflow API for public access
}

// Form schema for workflow details
const workflowFormSchema = z.object({
  name: z.string().min(1, "Workflow name is required"),
  description: z.string().min(1, "Workflow description is required"),
});

// Create a wrapper component that includes the onDelete handler and debug state
const createNodeWithDelete = (
  onDelete: (nodeId: string) => void,
  isDebugMode: boolean,
  debugState: any,
  nextTargetNodes: Set<string>,
  cutNodes: Set<string>,
  isLight: boolean
) => {
  return (props: any) => (
    <TurboNode
      {...props}
      onDelete={onDelete}
      isDebugMode={isDebugMode}
      debugState={debugState.nodeStates?.[props.id] || "pending"}
      isActiveNode={debugState.activeNodeId === props.id}
      isVisitedNode={debugState.visitedNodeIds?.has(props.id) || false}
      isNextTarget={nextTargetNodes.has(props.id)}
      isCut={cutNodes.has(props.id)}
      isLight={isLight} // <--- forwarded
    />
  );
};

// Create a wrapper component for Chart nodes (now accepts isLight)
const createChartNodeWithDelete = (
  onDelete: (nodeId: string) => void,
  isDebugMode: boolean,
  debugState: any,
  nextTargetNodes: Set<string>,
  cutNodes: Set<string>,
  isLight: boolean // <--- added param
) => {
  return (props: any) => (
    <ChartNode
      {...props}
      onDelete={onDelete}
      isDebugMode={isDebugMode}
      debugState={debugState.nodeStates?.[props.id] || "pending"}
      isActiveNode={debugState.activeNodeId === props.id}
      isVisitedNode={debugState.visitedNodeIds?.has(props.id) || false}
      isNextTarget={nextTargetNodes.has(props.id)}
      isCut={cutNodes.has(props.id)}
      isLight={isLight} // <--- forwarded
    />
  );
};

// Define node types using Turbo Flow components with delete functionality and debug state
const createNodeTypes = (
  onDelete: (nodeId: string) => void,
  apiNodeTypes: ApiNodeType[], // renamed to avoid shadowing
  isDebugMode: boolean,
  debugState: any,
  nextTargetNodes: Set<string>,
  cutNodes: Set<string>,
  isLight: boolean,
  onNoteUpdate?: (
    noteId: string,
    position: { x: number; y: number },
    content?: string
  ) => Promise<void>,
  onNoteDelete?: (noteId: string) => Promise<void>,
  activeNoteId?: string | null,
  setActiveNoteId?: (id: string | null) => void
): NodeTypes => {
  const nodeTypesMap: NodeTypes = {};

  apiNodeTypes.forEach((nt) => {
    if (nt.id === "Chart") {
      nodeTypesMap[nt.id] = createChartNodeWithDelete(
        onDelete,
        isDebugMode,
        debugState,
        nextTargetNodes,
        cutNodes,
        isLight
      );
    } else {
      nodeTypesMap[nt.id] = createNodeWithDelete(
        onDelete,
        isDebugMode,
        debugState,
        nextTargetNodes,
        cutNodes,
        isLight
      );
    }
  });

  // Add NoteNode type (notes don't have connections, so no handles)
  nodeTypesMap["note"] = (props: any) => (
    <NoteNode
      {...props}
      activeNoteId={activeNoteId}
      setActiveNoteId={setActiveNoteId}
      onNoteUpdate={onNoteUpdate}
      onNoteDelete={onNoteDelete}
    />
  );

  return nodeTypesMap;
};

// Define edge types using Turbo Flow styling with debug support
const createEdgeTypes = (
  isDebugMode: boolean,
  debugState: any,
  onEdgeHover: any,
  onEdgeLeave: any,
  editorMode: string,
  selectedNode: any,
  selectedEdgeId: string | null,
  isThicknessEnabled: boolean,
  thicknessLevel: string,
  isLight: boolean // <-- comma + boolean
) => ({
  turbo: (props: any) => (
    <TurboEdge
      {...props}
      isDebugMode={isDebugMode}
      debugState={props.data?.debugState || "pending"}
      editorMode={props.data?.editorMode || editorMode}
      isConnectedToSelected={props.data?.isConnectedToSelected || false}
      isActiveInDebug={props.data?.isActiveInDebug || false}
      isActivatedThisSession={props.data?.isActivatedThisSession || false}
      isSelected={props.id === selectedEdgeId}
      onEdgeHover={onEdgeHover}
      onEdgeLeave={onEdgeLeave}
      isThicknessEnabled={isThicknessEnabled}
      thicknessLevel={thicknessLevel}
      isDarkMode={!isLight} // 👈 key line: invert `isLight`
    />
  ),
});

// Helper function to get node icon
const getNodeIcon = (nodeType: string) => {
  const iconSize = "w-5 h-5";
  switch (nodeType) {
    case "Entry":
      return <ZapIcon className={iconSize} />;
    case "Switch":
      return <RefreshCw className={iconSize} />;
    case "Iterator":
      return <Repeat className={iconSize} />;
    case "Text":
      return <Hash className={iconSize} />;
    case "ToJson":
      return <Hash className={iconSize} />;
    case "Parameter":
      return <Cog className={iconSize} />;
    case "API":
      return <Globe className={iconSize} />;
    case "LLM":
      return <MessageSquare className={iconSize} />;
    case "KeyValueSet":
      return <Key className={iconSize} />;
    case "KeyValueGet":
      return <Key className={iconSize} />;
    case "GlobalData":
      return <Database className={iconSize} />;
    case "Response":
      return <MessageSquare className={iconSize} />;
    case "BarChart":
      return <Layout className={iconSize} />;
    case "Chart":
      return <Layout className={iconSize} />;
    default:
      return <ZapIcon className={iconSize} />;
  }
};

// Helper function to get node color
const getNodeColor = (nodeType: string) => {
  switch (nodeType) {
    case "Entry":
      return "#10b981";
    case "Switch":
      return "#f59e0b";
    case "Iterator":
      return "#3b82f6";
    case "Text":
      return "#8b5cf6";
    case "ToJson":
      return "#f59e0b";
    case "Parameter":
      return "#6366f1";
    case "API":
      return "#3b82f6";
    case "LLM":
      return "#ec4899";
    case "KeyValueSet":
      return "#ef4444";
    case "KeyValueGet":
      return "#ef4444";
    case "GlobalData":
      return "#06b6d4";
    case "Response":
      return "#10b981";
    case "BarChart":
      return "#8b5cf6";
    case "Chart":
      return "#06b6d4";
    default:
      return "#6b7280";
  }
};

// Helper function to get node category
const getNodeCategory = (module: string) => {
  switch (module) {
    case "entry_node":
      return "Flow Control";
    case "switch_node":
      return "Flow Control";
    case "iterator_node":
      return "Flow Control";
    case "text_node":
      return "Data Processing";
    case "toJson_node":
      return "Data Processing";
    case "parameter_node":
      return "Data Processing";
    case "api_node":
      return "External Services";
    case "llm_node":
      return "External Services";
    case "keyvalue_set_node":
      return "Data Storage";
    case "keyvalue_get_node":
      return "Data Storage";
    case "global_node":
      return "Data Storage";
    case "response_node":
      return "Output";
    case "barchart_node":
      return "Data Visualization";
    case "chart_node":
      return "Data Visualization";
    default:
      return "General";
  }
};

// Reusable FullScreenLoader Component
interface FullScreenLoaderProps {
  isVisible: boolean;
  title: string;
  description: string;
}

interface FullScreenLoaderProps {
  isVisible: boolean;
  title: string;
  description: string;
  isLight: boolean; // ← added
}

const FullScreenLoader = ({
  isVisible,
  title,
  description,
  isLight,
}: FullScreenLoaderProps) => {
  if (!isVisible) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] backdrop-blur-sm flex items-center justify-center",
        isLight ? "bg-black/20" : "bg-black/50"
      )}
    >
      <div
        className={cn(
          "rounded-lg p-8 shadow-2xl border",
          isLight ? "bg-white border-gray-300" : "bg-slate-800 border-slate-700"
        )}
      >
        <div className="flex flex-col items-center space-y-4">
          {/* Spinning loader */}
          <div className="relative">
            <div
              className={cn(
                "w-12 h-12 border-4 rounded-full animate-spin",
                isLight
                  ? "border-gray-300 border-t-blue-600"
                  : "border-slate-600 border-t-blue-500"
              )}
            ></div>

            <div
              className={cn(
                "absolute inset-0 w-12 h-12 border-4 border-transparent rounded-full animate-spin",
                isLight ? "border-r-purple-600" : "border-r-purple-500"
              )}
              style={{
                animationDirection: "reverse",
                animationDuration: "0.8s",
              }}
            ></div>
          </div>

          {/* Loading text */}
          <div className="text-center">
            <h3
              className={cn(
                "font-semibold text-lg mb-2",
                isLight ? "text-gray-900" : "text-white"
              )}
            >
              {title}
            </h3>
            <p
              className={cn(
                "text-sm",
                isLight ? "text-gray-600" : "text-slate-400"
              )}
            >
              {description}
            </p>
          </div>

          {/* Progress dots */}
          <div className="flex space-x-2">
            <div
              className={cn(
                "w-2 h-2 rounded-full animate-pulse",
                isLight ? "bg-blue-600" : "bg-blue-500"
              )}
            ></div>

            <div
              className={cn(
                "w-2 h-2 rounded-full animate-pulse",
                isLight ? "bg-purple-600" : "bg-purple-500"
              )}
              style={{ animationDelay: "0.2s" }}
            ></div>

            <div
              className={cn(
                "w-2 h-2 rounded-full animate-pulse",
                isLight ? "bg-green-600" : "bg-green-500"
              )}
              style={{ animationDelay: "0.4s" }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Remove static workflow data - only load from API
const WorkflowEditor = ({
  workflowId,
  workflowName,
  workflowDescription = "",
  agentId,
  onBack,
  workflowAPI: propWorkflowAPI,
}: WorkflowEditorProps) => {
  // Workflow editor always uses dark mode regardless of theme setting
  const isDarkMode = true;

  // Initialize workflow service and navigation
  const defaultWorkflowAPI = useWorkflowAPI();
  const workflowAPI = propWorkflowAPI || defaultWorkflowAPI;
  const dashboardService = useDashboardService();
  const navigate = useNavigate();

  console.log(workflowId, "How to create WorkFlow Id");

  // Initialize chat API service
  const {
    get,
    post,
    delete: deleteRequest,
  } = useExternalApiService("workflow-editor");

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  const noteClickTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastClickedNoteIdRef = useRef<string | null>(null);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (noteClickTimerRef.current) {
        clearTimeout(noteClickTimerRef.current);
      }
    };
  }, []);

  const [originalPositions, setOriginalPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  // Helper functions for position tracking
  const hasPositionChanged = useCallback(
    (nodeId: string, newPosition: { x: number; y: number }): boolean => {
      const originalPos = originalPositions[nodeId];
      if (!originalPos) return true;
      return (
        Math.abs(originalPos.x - newPosition.x) > 1 ||
        Math.abs(originalPos.y - newPosition.y) > 1
      );
    },
    [originalPositions]
  );

  const updateOriginalPosition = useCallback(
    (nodeId: string, position: { x: number; y: number }) => {
      setOriginalPositions((prev) => ({
        ...prev,
        [nodeId]: position,
      }));
    },
    []
  );

  // Initialize undo/redo functionality

  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [isPropertiesPanelOpen, setIsPropertiesPanelOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState("Data");
  const [layoutDirection, setLayoutDirection] = useState<"TB" | "LR">("LR");
  const [isLayouting, setIsLayouting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [nodeTypes, setNodeTypes] = useState<ApiNodeType[]>([]);

  // Connection line thickness state
  const [isConnectionThicknessEnabled, setIsConnectionThicknessEnabled] =
    useState(false);
  const [connectionThickness, setConnectionThickness] = useState<
    "minimal" | "1x" | "2x" | "3x" | "4x" | "5x"
  >("minimal");
  const [showThicknessDropdown, setShowThicknessDropdown] = useState(false);
  // Ref to call loadWorkflowById from earlier-declared callbacks
  const loadWorkflowByIdRef = useRef<
    ((workflowId: string) => Promise<void>) | null
  >(null);

  // Keyboard shortcut toggle state
  const [isKeyboardShortcutsEnabled, setIsKeyboardShortcutsEnabled] =
    useState(false);

  // Confirmation dialog state for workflow deletion
  const [isWorkflowDeleteDialogOpen, setIsWorkflowDeleteDialogOpen] =
    useState(false);
  const [workflowToDelete, setWorkflowToDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  // Toggle keyboard shortcuts
  const toggleKeyboardShortcuts = useCallback(() => {
    setIsKeyboardShortcutsEnabled((prev) => {
      const newState = !prev;
      toast.success(`Keyboard shortcuts ${newState ? "enabled" : "disabled"}`);
      return newState;
    });
  }, []);
  const [isDeletingWorkflow, setIsDeletingWorkflow] = useState(false);

  // Edit workflow details state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Export workflow state
  const [isExporting, setIsExporting] = useState(false);
  const [isExportLoading, setIsExportLoading] = useState(false);

  // Right sidebar state
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);
  const [chatWidth, setChatWidth] = useState(480); // Default width (1.5x of original 320px)
  const [isResizing, setIsResizing] = useState(false);
  const [chatMode, setChatMode] = useState<"agent" | "workflow-ai">("agent"); // Toggle between regular chat and workflow AI chat


  // Chat-related state
  const [conversations, setConversations] = useState<ConversationListItem[]>(
    []
  );
  const [selectedConversation, setSelectedConversation] =
    useState<ConversationListItem | null>(null);
  const [messages, setMessages] = useState<ApiMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [lastResponseId, setLastResponseId] = useState<string | null>(null);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasLoadedConversations, setHasLoadedConversations] = useState(false);
  const [conversationsLoadedAt, setConversationsLoadedAt] = useState<
    number | null
  >(null);
  const { theme, setTheme } = useTheme();

  console.log(theme, "Verify Theme data");

  const form = useForm<z.infer<typeof workflowFormSchema>>({
    resolver: zodResolver(workflowFormSchema),
    defaultValues: {
      name: workflowName,
      description: workflowDescription,
    },
  });

  // Load workflow details for editing
  const loadWorkflowDetails = useCallback(async () => {
    try {
      // Get workflow details from API
      const workflows = await workflowAPI.getAgentWorkflows(agentId || "");
      const currentWorkflow = workflows.find(
        (w) => w.workflow_id === workflowId
      );

      if (currentWorkflow) {
        form.reset({
          name: currentWorkflow.name,
          description: currentWorkflow.description,
        });
      }
    } catch (error) {
      console.error("Error loading workflow details:", error);
    }
  }, [workflowId, agentId, workflowAPI, form]);

  // Edit workflow details handler
  const handleEditWorkflow = async (
    values: z.infer<typeof workflowFormSchema>
  ) => {
    try {
      setIsEditing(true);
      await workflowAPI.updateWorkflowDetails(workflowId, {
        name: values.name,
        description: values.description,
      });

      // Update the current workflow name
      setCurrentWorkflowName(values.name);

      toast.success("Workflow updated successfully");

      form.reset();
      setIsEditDialogOpen(false);
    } catch (error) {
      console.error("Error updating workflow:", error);
      toast.error("Failed to update workflow");
    } finally {
      setIsEditing(false);
    }
  };

  // Export workflow handler
  const handleExportWorkflow = async () => {
    try {
      setIsExporting(true);
      setIsExportLoading(true);

      // Call the export API
      const exportData = await workflowAPI.exportWorkflow(workflowId);

      // Create and download the JSON file using native save dialog
      const jsonString = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });

      // Try to use the File System Access API for native save dialog
      if ("showSaveFilePicker" in window) {
        try {
          const fileHandle = await (window as any).showSaveFilePicker({
            suggestedName: `${currentWorkflowName.replace(
              /[^a-z0-9]/gi,
              "_"
            )}.json`,
            types: [
              {
                description: "JSON files",
                accept: {
                  "application/json": [".json"],
                },
              },
            ],
          });

          const writable = await fileHandle.createWritable();
          await writable.write(blob);
          await writable.close();
        } catch (error) {
          // If user cancels or API fails, fall back to download
          console.log(
            "Save dialog cancelled or not supported, falling back to download"
          );
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `${currentWorkflowName.replace(
            /[^a-z0-9]/gi,
            "_"
          )}.json`;
          link.style.display = "none";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }
      } else {
        // Fallback for browsers that don't support File System Access API
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${currentWorkflowName.replace(
          /[^a-z0-9]/gi,
          "_"
        )}.json`;
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      toast.success(
        `Workflow "${currentWorkflowName}" has been exported successfully.`
      );
    } catch (error) {
      console.error("Error exporting workflow:", error);
      toast.error("Failed to export workflow. Please try again.");
    } finally {
      setIsExporting(false);
      setIsExportLoading(false);
    }
  };

  // Load workflow details when edit dialog opens
  const handleEditDialogOpen = useCallback(
    (open: boolean) => {
      setIsEditDialogOpen(open);
      if (open) {
        loadWorkflowDetails();
      }
    },
    [loadWorkflowDetails]
  );

  // Initialize form with workflow details when component mounts
  useEffect(() => {
    if (workflowName && workflowDescription) {
      form.reset({
        name: workflowName,
        description: workflowDescription,
      });
    }
  }, [workflowName, workflowDescription, form]);

  // Helper function to get default pins for a node type
  const getDefaultPinsForNodeType = useCallback(
    (
      nodeTypeId: string,
      pinType: "input_pins" | "output_pins" | "next_pins" | "trigger_pins"
    ) => {
      const nodeType = nodeTypes.find((nt) => nt.id === nodeTypeId);
      return nodeType?.pins?.[pinType] || [];
    },
    [nodeTypes]
  );

  // Helper function to check if a pin is a default pin
  const isDefaultPin = useCallback(
    (
      nodeTypeId: string,
      pinType: "input_pins" | "output_pins" | "next_pins" | "trigger_pins",
      pinName: string
    ) => {
      const defaultPins = getDefaultPinsForNodeType(nodeTypeId, pinType);
      return defaultPins.some((pin) => pin.name === pinName);
    },
    [getDefaultPinsForNodeType]
  );

  // New state for pin management
  const [addingPin, setAddingPin] = useState<{
    type: "input" | "output" | "out";
    value: string;
  } | null>(null);
  const [editingPin, setEditingPin] = useState<{
    type: "input" | "output" | "out";
    index: number;
    value: string;
  } | null>(null);

  // State for NodeEditor
  const [nodeEditorData, setNodeEditorData] = useState<{
    nodeId: string;
    nodeData: any;
    nodeType: any;
    position: { x: number; y: number };
  } | null>(null);

  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // State for node delete confirmation
  const [isNodeDeleteDialogOpen, setIsNodeDeleteDialogOpen] = useState(false);
  const [nodeToDelete, setNodeToDelete] = useState<string | null>(null);

  // Editor mode state - tracks the current mode: 'edit', 'test-run', or 'debug'
  const [editorMode, setEditorMode] = useState<"edit" | "test-run" | "debug">(
    "edit"
  );

  // Debug mode state
  const [isDebugMode, setIsDebugMode] = useState(false);
  const [debugState, setDebugState] = useState<{
    currentStateId: string | null;
    activeNodes: Set<string>;
    visitedNodes: Set<string>;
    nodeStates: Record<string, "pending" | "active" | "completed" | "error">;
    connectionStates: Record<
      string,
      "pending" | "active" | "completed" | "error"
    >;
    pinValues: Record<string, Record<string, any>>;
    activatedConnectors: Set<string>; // Track connectors that have been activated this session
    actionStack: Array<{
      type: string;
      id: string;
      source_node: string;
      destination_node: string;
    }>;
    activeNodeId: string | null;
    visitedNodeIds: Set<string>;
  }>({
    currentStateId: null,
    activeNodes: new Set(),
    visitedNodes: new Set(),
    nodeStates: {},
    connectionStates: {},
    pinValues: {},
    activatedConnectors: new Set(),
    actionStack: [],
    activeNodeId: null,
    visitedNodeIds: new Set(),
  });

  // Initialize undo/redo functionality
  const {
    recordAction,
    undo: undoAction,
    redo: redoAction,
    canUndo,
    canRedo,
    clearHistory,
    cleanupHistoryForDeletedItem,
    cleanupHistoryForDeletedItems,
    isProcessing: isUndoRedoProcessing,
  } = useUndoRedo({
    workflowId,
    nodes,
    setNodes,
    edges,
    setEdges,
    workflowAPI,
    nodeTypes,
    providerType: getUndoRedoProvider(),
    isDebugMode,
  });

  // Update edges with debug metadata for animations
  useEffect(() => {
    if (!isDebugMode) return;

    setEdges((currentEdges) =>
      currentEdges.map((edge) => {
        const isActivated = debugState.activatedConnectors.has(edge.id);
        const connectionState =
          debugState.connectionStates[edge.id] || "pending";

        return {
          ...edge,
          data: {
            ...edge.data,
            isActiveInDebug: connectionState === "active",
            isActivatedThisSession: isActivated,
            debugState: connectionState,
            editorMode: editorMode,
          },
        };
      })
    );
  }, [debugState, isDebugMode, editorMode, setEdges]);

  // Custom back handler that always navigates to Workflow Manager
  const handleBackToWorkflowManager = useCallback(async () => {
    // Clear undo/redo history before navigating away
    await clearHistory();

    // Reset chat state when going back
    resetChatState();

    if (agentId) {
      // Check if we're in a shared route context by looking at the current URL
      const currentPath = window.location.pathname;
      const isSharedRoute = currentPath.includes("/shared/");

      if (isSharedRoute) {
        // Extract username from the shared route path
        const pathParts = currentPath.split("/");
        const sharedIndex = pathParts.indexOf("shared");
        if (sharedIndex !== -1 && pathParts[sharedIndex + 1]) {
          const username = pathParts[sharedIndex + 1];
          navigate(`/agent/${agentId}/shared/${username}`);
        } else {
          // Fallback to onBack if we can't determine the username
          onBack();
        }
      } else {
        // Private route - navigate to workflows
        navigate(`/agent/${agentId}/workflows`);
      }
    } else {
      // Fallback to the original onBack if no agentId
      onBack();
    }
  }, [agentId, navigate, onBack, clearHistory]);

  // Wrapper functions to handle visual feedback for undo/redo
  const handleUndo = useCallback(async () => {
    const affectedNodeId = await undoAction();
    if (affectedNodeId) {
      // Find and select the affected node
      const affectedNode = nodes.find((node) => node.id === affectedNodeId);
      if (affectedNode) {
        setSelectedNode(affectedNode);
        setIsPropertiesPanelOpen(true);
        // Add visual feedback with a brief highlight
        toast.success(`Undo: ${affectedNode.data?.name || "Node"} restored`);
      }
    }
  }, [undoAction, nodes, setSelectedNode, setIsPropertiesPanelOpen]);

  const handleRedo = useCallback(async () => {
    const affectedNodeId = await redoAction();
    if (affectedNodeId) {
      // Find and select the affected node
      const affectedNode = nodes.find((node) => node.id === affectedNodeId);
      if (affectedNode) {
        setSelectedNode(affectedNode);
        setIsPropertiesPanelOpen(true);
        // Add visual feedback with a brief highlight
        toast.success(
          `Redo: ${affectedNode.data?.name || "Node"} action reapplied`
        );
      }
    }
  }, [redoAction, nodes, setSelectedNode, setIsPropertiesPanelOpen]);

  // Debug popup state
  const [debugPopupOpen, setDebugPopupOpen] = useState(false);
  const [debugPopupNodeId, setDebugPopupNodeId] = useState<string | null>(null);
  const [debugPopupPosition, setDebugPopupPosition] = useState({
    x: 20,
    y: 20,
  });
  const [debugPopupDragged, setDebugPopupDragged] = useState(false);
  const [debugPanelNodeId, setDebugPanelNodeId] = useState<string | null>(null);
  const [nextTargetNodes, setNextTargetNodes] = useState<Set<string>>(
    new Set()
  );
  const [isDebugLoading, setIsDebugLoading] = useState(false);
  const [isExecutionCompleted, setIsExecutionCompleted] = useState(false);

  // Run All button state
  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const shouldContinueAutoRunRef = useRef(true); // Using ref instead of state to avoid stale closure

  const [sessionCache, setSessionCache] = useState<{
    visitedNodes: Set<string>;
    activeConnection: any;
    nodeDebugValues: Map<string, any>;
  }>({
    visitedNodes: new Set(),
    activeConnection: null,
    nodeDebugValues: new Map(),
  });

  // Current workflow name state (updates when switching workflows)
  const [currentWorkflowName, setCurrentWorkflowName] = useState(workflowName);

  // Palette UI state
  const [paletteLayout, setPaletteLayout] = useState<"expanded" | "compact">(
    () =>
      (localStorage.getItem("workflow-palette-layout") as
        | "expanded"
        | "compact") || "expanded"
  );
  const [paletteCollapsed, setPaletteCollapsed] = useState<boolean>(false); // Always start expanded
  const [paletteMode, setPaletteMode] = useState<"nodes" | "workflows">(
    () =>
      (localStorage.getItem("workflow-palette-mode") as
        | "nodes"
        | "workflows") || "nodes"
  );

  // Agents state
  const [agents, setAgents] = useState<Agent[]>([]);
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [agentsLoaded, setAgentsLoaded] = useState(false); // Cache flag

  // Agent workflows state (workflows for selected agent)
  const [agentWorkflows, setAgentWorkflows] = useState<any[]>([]);
  const [agentWorkflowsLoading, setAgentWorkflowsLoading] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  // Workflows state
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [workflowsLoading, setWorkflowsLoading] = useState(false);
  const [workflowsLoaded, setWorkflowsLoaded] = useState(false); // Cache flag

  // Workflow loading state for full-screen loader
  const [isWorkflowLoading, setIsWorkflowLoading] = useState(false);
  const [isPasteOperation, setIsPasteOperation] = useState(false);

  // New workflow dialog state
  const [showNewWorkflowDialog, setShowNewWorkflowDialog] = useState(false);
  const [newWorkflowName, setNewWorkflowName] = useState("");
  const [newWorkflowDescription, setNewWorkflowDescription] = useState("");
  const [creatingWorkflow, setCreatingWorkflow] = useState(false);

  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();
  const [draggedNodeType, setDraggedNodeType] = useState<string | null>(null);

  // Global clipboard
  const {
    clipboard,
    setClipboard,
    clearClipboard,
    isClipboardValid,
    copyToGlobalClipboard,
  } = useGlobalClipboard();
  const [cutNodes, setCutNodes] = useState<Set<string>>(new Set());
  const [showCopyDropdown, setShowCopyDropdown] = useState(false);
  const [selectionMode, setSelectionMode] = useState<
    "normal" | "lasso" | "selection" | "area"
  >("normal");
  const [isLassoSelecting, setIsLassoSelecting] = useState(false);
  const [lassoPath, setLassoPath] = useState<string>("");
  const [lassoStartPoint, setLassoStartPoint] = useState<{
    x: number;
    y: number;
  } | null>(null);

  // Area selection state
  const [isAreaSelecting, setIsAreaSelecting] = useState(false);
  const [areaSelectionStart, setAreaSelectionStart] = useState<{
    x: number;
    y: number;
    flowX?: number;
    flowY?: number;
  } | null>(null);
  const [areaSelectionEnd, setAreaSelectionEnd] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [areaSelectionRect, setAreaSelectionRect] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const [selectedNodes, setSelectedNodes] = useState<Node[]>([]);
  const [selectedEdges, setSelectedEdges] = useState<Edge[]>([]);
  const [isPasteMode, setIsPasteMode] = useState(false);
  const [showSelectionOptions, setShowSelectionOptions] = useState(false);

  // Clipboard management functions - now using global clipboard

  const getConnectedEdges = useCallback(
    (nodeIds: string[]) => {
      return edges.filter(
        (edge) => nodeIds.includes(edge.source) && nodeIds.includes(edge.target)
      );
    },
    [edges]
  );

  const generateNewNodeIds = useCallback((nodes: Node[]) => {
    const idMap = new Map<string, string>();
    nodes.forEach((node) => {
      const newId = `${node.id}_copy_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      idMap.set(node.id, newId);
    });
    return idMap;
  }, []);

  // Clipboard operation functions
  const handleCopy = useCallback(
    (includeConnections: boolean = true) => {
      if (selectedNodes.length === 0) return;

      // Cancel any cut operation if copy is performed
      if (cutNodes.size > 0) {
        setCutNodes(new Set());
        toast.info("Cut operation cancelled - copy performed instead");
      }

      const edgesToCopy = includeConnections
        ? getConnectedEdges(selectedNodes.map((n) => n.id))
        : [];
      const nodeTypes = selectedNodes
        .map((node) => node.type)
        .filter((type, index, self) => self.indexOf(type) === index);

      copyToGlobalClipboard({
        nodes: selectedNodes,
        edges: edgesToCopy,
        type: "copy",
        sourceWorkflowId: workflowId,
        sourceAgentId: agentId,
        nodeTypes,
      });

      const connectionText = includeConnections
        ? ` and ${edgesToCopy.length} connection(s)`
        : "";
      toast.success(`Copied ${selectedNodes.length} node(s)${connectionText}`);
      setShowCopyDropdown(false);
    },
    [
      selectedNodes,
      getConnectedEdges,
      copyToGlobalClipboard,
      cutNodes,
      workflowId,
      agentId,
    ]
  );

  const handleCopyButtonClick = useCallback(() => {
    setShowCopyDropdown(!showCopyDropdown);
  }, [showCopyDropdown]);

  // Handle thickness dropdown click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (
        showThicknessDropdown &&
        !target.closest("[data-thickness-dropdown]") &&
        !target.closest("[data-thickness-button]")
      ) {
        setShowThicknessDropdown(false);
      }
    };

    if (showThicknessDropdown) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [showThicknessDropdown]);

  const handleCut = useCallback(() => {
    if (selectedNodes.length === 0) return;

    // Cancel any previous cut operation
    setCutNodes(new Set());

    const connectedEdges = getConnectedEdges(selectedNodes.map((n) => n.id));
    const nodeTypes = selectedNodes
      .map((node) => node.type)
      .filter((type, index, self) => self.indexOf(type) === index);

    copyToGlobalClipboard({
      nodes: selectedNodes,
      edges: connectedEdges,
      type: "cut",
      sourceWorkflowId: workflowId,
      sourceAgentId: agentId,
      nodeTypes,
    });

    // Note: Cut operation will be recorded during paste, not here
    // This ensures we have both original and new node data for proper undo

    // Mark nodes as cut (grayed out) but don't remove them yet
    const nodeIdsToCut = selectedNodes.map((n) => n.id);
    setCutNodes(new Set(nodeIdsToCut));

    // Clear selection
    setSelectedNodes([]);
    setSelectedEdges([]);
    setSelectedNode(null);

    toast.success(
      `Cut ${selectedNodes.length} node(s) and ${connectedEdges.length} connection(s) - paste to confirm removal`
    );
  }, [
    selectedNodes,
    getConnectedEdges,
    copyToGlobalClipboard,
    workflowId,
    agentId,
    recordAction,
  ]);

  const handlePaste = useCallback(
    async (pastePosition?: { x: number; y: number }) => {
      if (!clipboard || !isClipboardValid()) {
        toast.error("No valid clipboard data to paste");
        return;
      }

      // Check if this is a cross-workflow/agent paste
      const isCrossWorkflow = clipboard.sourceWorkflowId !== workflowId;
      const isCrossAgent = clipboard.sourceAgentId !== agentId;

      if (isCrossWorkflow || isCrossAgent) {
        // Check node type compatibility
        const currentNodeTypes = nodeTypes.map((nt) => nt.id);
        const incompatibleTypes = clipboard.nodeTypes.filter(
          (type) => !currentNodeTypes.includes(type)
        );

        if (incompatibleTypes.length > 0) {
          toast.error(
            `Cannot paste: Node types ${incompatibleTypes.join(
              ", "
            )} are not available in this workflow`
          );
          return;
        }

        // Show cross-paste confirmation
        const sourceInfo = isCrossAgent
          ? `Agent ${clipboard.sourceAgentId}, Workflow ${clipboard.sourceWorkflowId}`
          : `Workflow ${clipboard.sourceWorkflowId}`;

        toast.info(`Pasting from ${sourceInfo}`);
      }

      const idMap = generateNewNodeIds(clipboard.nodes);

      // Create new nodes with updated IDs and positions
      const newNodes = clipboard.nodes.map((node) => {
        const newId = idMap.get(node.id)!;

        // If pastePosition is provided, use it as the center point for the pasted nodes
        // Otherwise, use a default offset
        let offset = { x: 50, y: 50 };
        if (pastePosition) {
          // Calculate the center of the original nodes
          const originalCenter = {
            x:
              clipboard.nodes.reduce((sum, n) => sum + n.position.x, 0) /
              clipboard.nodes.length,
            y:
              clipboard.nodes.reduce((sum, n) => sum + n.position.y, 0) /
              clipboard.nodes.length,
          };
          offset = {
            x: pastePosition.x - originalCenter.x,
            y: pastePosition.y - originalCenter.y,
          };
        }

        const newPosition = {
          x: node.position.x + offset.x,
          y: node.position.y + offset.y,
        };

        return {
          ...node,
          id: newId,
          position: newPosition,
        };
      });

      // Create new edges with updated IDs
      const newEdges = clipboard.edges.map((edge) => ({
        ...edge,
        id: `${edge.id}_copy_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`,
        source: idMap.get(edge.source)!,
        target: idMap.get(edge.target)!,
      }));

      // If this was a cut operation, only remove if it's from the same workflow
      if (clipboard.type === "cut" && !isCrossWorkflow) {
        const originalNodeIds = clipboard.nodes.map((n) => n.id);
        const originalEdgeIds = clipboard.edges.map((e) => e.id);

        setNodes((prevNodes) =>
          prevNodes.filter((node) => !originalNodeIds.includes(node.id))
        );
        setEdges((prevEdges) =>
          prevEdges.filter((edge) => !originalEdgeIds.includes(edge.id))
        );

        // Clear cut nodes
        setCutNodes(new Set());
      } else if (clipboard.type === "cut" && isCrossWorkflow) {
        // For cross-workflow cut, just clear the cut state
        setCutNodes(new Set());
        toast.info(
          "Cut operation completed - original nodes remain in source workflow"
        );
      }

      try {
        setIsPasteOperation(true);

        // Call backend API to perform copy/cut paste
        const payload = {
          source_workflow_id: clipboard.sourceWorkflowId,
          destination_workflow_id: workflowId,
          type: clipboard.type as "copy" | "cut",
          keep_connections: true,
          nodes: clipboard.nodes.map((n) => {
            const newId = idMap.get(n.id);
            const newNode = newNodes.find((nn: Node) => nn.id === newId);
            return {
              node_id: n.id,
              location: newNode?.position || undefined,
            };
          }),
        };

        const result = await workflowAPI.copyNodes(payload);

        // Update newNodes with actual server-generated IDs from API response
        const updatedNewNodes = newNodes.map((localNode, index) => {
          const serverNode = result[index];
          return {
            ...localNode,
            id: serverNode.id, // Use actual server ID
            data: {
              ...localNode.data,
              // Update any server-specific data if needed
            },
          };
        });

        // Update newEdges with actual server-generated node IDs
        const updatedNewEdges = newEdges.map((edge) => {
          const sourceNode = updatedNewNodes.find((n) => n.id === edge.source);
          const targetNode = updatedNewNodes.find((n) => n.id === edge.target);

          if (sourceNode && targetNode) {
            return {
              ...edge,
              source: sourceNode.id,
              target: targetNode.id,
            };
          }
          return edge;
        });

        // Record the paste action for undo/redo with actual server IDs
        if (clipboard.type === "cut") {
          // For cut operations, record as a cut/paste operation
          recordAction({
            type: "BULK_NODE_CUT_PASTE",
            originalNodeIds: clipboard.nodes.map((n) => n.id),
            originalNodes: clipboard.nodes,
            originalConnections: clipboard.edges,
            newNodeIds: updatedNewNodes.map((n) => n.id), // Use actual server IDs
            newNodes: updatedNewNodes,
            newConnections: updatedNewEdges,
          });
        } else {
          // For copy operations, record as a create operation
          recordAction({
            type: "BULK_NODE_CREATE",
            nodeIds: updatedNewNodes.map((n) => n.id), // Use actual server IDs
            nodes: updatedNewNodes,
            connections: updatedNewEdges,
          });
        }

        // Add nodes and edges to local state with actual server IDs
        setNodes((prevNodes) => [...prevNodes, ...updatedNewNodes]);
        setEdges((prevEdges) => [...prevEdges, ...updatedNewEdges]);

        // Clear cut marks if any
        setCutNodes(new Set());

        // Refresh connections from the server to keep edges in sync after paste
        if (loadWorkflowByIdRef.current) {
          await loadWorkflowByIdRef.current(workflowId);
        }

        const operationText = clipboard.type === "cut" ? "Moved" : "Pasted";
        const crossInfo = isCrossWorkflow ? " (cross-workflow)" : "";
        toast.success(
          `${operationText} ${clipboard.nodes.length} node(s)${crossInfo}`
        );
      } catch (e) {
        console.error("Paste via API failed, falling back to local paste:", e);
        // Fallback to local behavior to avoid user disruption
        setNodes((prevNodes) => [...prevNodes, ...newNodes]);
        setEdges((prevEdges) => [...prevEdges, ...newEdges]);
        setSelectedNodes(newNodes);
        setSelectedEdges(newEdges);
        toast.success("Pasted locally");
      } finally {
        setIsPasteOperation(false);
      }
    },
    [
      clipboard,
      isClipboardValid,
      generateNewNodeIds,
      setNodes,
      setEdges,
      workflowId,
      agentId,
      nodeTypes,
      workflowAPI,
    ]
  );

  // Lasso selection functions
  const handleLassoStart = useCallback(
    (event: React.MouseEvent) => {
      if (selectionMode !== "lasso") return;

      // Only start lasso if clicking on empty canvas area
      const target = event.target as HTMLElement;
      if (
        target.closest(".react-flow__node") ||
        target.closest(".react-flow__edge")
      ) {
        return;
      }

      event.preventDefault();
      const rect = reactFlowWrapper.current?.getBoundingClientRect();
      if (!rect) return;

      const startPoint = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };

      setLassoStartPoint(startPoint);
      setIsLassoSelecting(true);
      setLassoPath(`M ${startPoint.x} ${startPoint.y}`);
    },
    [selectionMode]
  );

  const handleLassoMove = useCallback(
    (event: React.MouseEvent) => {
      if (!isLassoSelecting || !lassoStartPoint) return;

      event.preventDefault();
      const rect = reactFlowWrapper.current?.getBoundingClientRect();
      if (!rect) return;

      const currentPoint = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };

      setLassoPath((prev) => `${prev} L ${currentPoint.x} ${currentPoint.y}`);
    },
    [isLassoSelecting, lassoStartPoint]
  );

  const handleLassoEnd = useCallback(
    (event: React.MouseEvent) => {
      if (!isLassoSelecting || !lassoStartPoint) return;

      event.preventDefault();
      setIsLassoSelecting(false);

      // Close the lasso path
      setLassoPath((prev) => `${prev} Z`);

      // Find nodes within the lasso area
      const rect = reactFlowWrapper.current?.getBoundingClientRect();
      if (!rect) return;

      const lassoPoints = lassoPath
        .split(" ")
        .filter((point) => point.match(/^\d+\.?\d*$/));
      if (lassoPoints.length < 4) return;

      // Simple bounding box check for now - can be enhanced with proper polygon intersection
      const minX = Math.min(
        ...lassoPoints.filter((_, i) => i % 2 === 0).map(Number)
      );
      const maxX = Math.max(
        ...lassoPoints.filter((_, i) => i % 2 === 0).map(Number)
      );
      const minY = Math.min(
        ...lassoPoints.filter((_, i) => i % 2 === 1).map(Number)
      );
      const maxY = Math.max(
        ...lassoPoints.filter((_, i) => i % 2 === 1).map(Number)
      );

      const nodesInLasso = nodes.filter((node) => {
        const nodeRect = {
          x: node.position.x,
          y: node.position.y,
          width: 200, // Approximate node width
          height: 100, // Approximate node height
        };

        return !(
          nodeRect.x > maxX ||
          nodeRect.x + nodeRect.width < minX ||
          nodeRect.y > maxY ||
          nodeRect.y + nodeRect.height < minY
        );
      });

      // Use React Flow's selection system to select nodes
      if (nodesInLasso.length > 0) {
        // Create a selection change event
        const nodeChanges = nodesInLasso.map((node) => ({
          id: node.id,
          type: "select" as const,
          selected: true,
        }));

        // Apply the selection changes
        onNodesChange(nodeChanges);
      }

      // Clear lasso
      setTimeout(() => {
        setLassoPath("");
        setLassoStartPoint(null);
      }, 100);
    },
    [isLassoSelecting, lassoStartPoint, lassoPath, nodes, onNodesChange]
  );

  // Area selection handlers
  const handleAreaStart = useCallback(
    (event: React.MouseEvent) => {
      if (selectionMode !== "area") return;

      // Get screen coordinates relative to the ReactFlow container
      const rect = (event.target as Element).getBoundingClientRect();
      const screenX = event.clientX - rect.left;
      const screenY = event.clientY - rect.top;

      // Also get flow coordinates for node selection logic
      const flowPosition = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      setIsAreaSelecting(true);
      setAreaSelectionStart({
        x: screenX,
        y: screenY,
        flowX: flowPosition.x,
        flowY: flowPosition.y,
      });
      setAreaSelectionEnd({ x: screenX, y: screenY });
      setAreaSelectionRect({ x: screenX, y: screenY, width: 0, height: 0 });
    },
    [selectionMode, screenToFlowPosition]
  );

  const handleAreaMove = useCallback(
    (event: React.MouseEvent) => {
      if (!isAreaSelecting || !areaSelectionStart) return;

      // Get screen coordinates relative to the ReactFlow container
      const rect = (event.target as Element).getBoundingClientRect();
      const screenX = event.clientX - rect.left;
      const screenY = event.clientY - rect.top;

      setAreaSelectionEnd({ x: screenX, y: screenY });

      const rectX = Math.min(areaSelectionStart.x, screenX);
      const rectY = Math.min(areaSelectionStart.y, screenY);
      const rectWidth = Math.abs(screenX - areaSelectionStart.x);
      const rectHeight = Math.abs(screenY - areaSelectionStart.y);

      setAreaSelectionRect({
        x: rectX,
        y: rectY,
        width: rectWidth,
        height: rectHeight,
      });

      // Auto-zoom when approaching screen edges
      const edgeThreshold = 50;

      if (
        screenX < edgeThreshold ||
        screenX > rect.width - edgeThreshold ||
        screenY < edgeThreshold ||
        screenY > rect.height - edgeThreshold
      ) {
        // Trigger auto-zoom by slowly zooming out
        const currentZoom = 1.0; // This would need to be tracked from ReactFlow
        const zoomFactor = 0.95; // Zoom out slightly
        // Note: This is a simplified implementation. In a real scenario, you'd need to
        // track the current zoom level and use ReactFlow's zoom functions
        console.log(
          "Auto-zoom triggered at edge - would zoom out to:",
          currentZoom * zoomFactor
        );
      }
    },
    [isAreaSelecting, areaSelectionStart]
  );

  const handleAreaEnd = useCallback(
    (event: React.MouseEvent) => {
      if (!isAreaSelecting || !areaSelectionRect || !areaSelectionStart) return;

      // Get the end position in flow coordinates
      const endFlowPosition = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      // Create flow coordinate rectangle for node selection
      const flowRectX = Math.min(
        areaSelectionStart.flowX || 0,
        endFlowPosition.x
      );
      const flowRectY = Math.min(
        areaSelectionStart.flowY || 0,
        endFlowPosition.y
      );
      const flowRectWidth = Math.abs(
        endFlowPosition.x - (areaSelectionStart.flowX || 0)
      );
      const flowRectHeight = Math.abs(
        endFlowPosition.y - (areaSelectionStart.flowY || 0)
      );

      // Find nodes within the selection rectangle using flow coordinates
      const selectedNodeIds = nodes
        .filter((node) => {
          const nodeRect = {
            x: node.position.x,
            y: node.position.y,
            width: 200, // Approximate node width
            height: 100, // Approximate node height
          };

          return !(
            nodeRect.x > flowRectX + flowRectWidth ||
            nodeRect.x + nodeRect.width < flowRectX ||
            nodeRect.y > flowRectY + flowRectHeight ||
            nodeRect.y + nodeRect.height < flowRectY
          );
        })
        .map((node) => node.id);

      // Update selected nodes using ReactFlow's selection system
      if (selectedNodeIds.length > 0) {
        // Create selection changes for ReactFlow
        const selectionChanges = selectedNodeIds.map((nodeId) => ({
          id: nodeId,
          type: "select" as const,
          selected: true,
        }));

        // Apply selection changes
        onNodesChange(selectionChanges);

        // Also update local state for consistency
        const newSelectedNodes = nodes.filter((node) =>
          selectedNodeIds.includes(node.id)
        );
        setSelectedNodes(newSelectedNodes);
      }

      // Reset area selection
      setIsAreaSelecting(false);
      setAreaSelectionStart(null);
      setAreaSelectionEnd(null);
      setAreaSelectionRect(null);
    },
    [
      isAreaSelecting,
      areaSelectionRect,
      areaSelectionStart,
      nodes,
      onNodesChange,
      screenToFlowPosition,
    ]
  );

  const setSelectionModeAndClose = useCallback(
    (mode: "normal" | "lasso" | "selection" | "area") => {
      setSelectionMode(mode);
      setShowSelectionOptions(false);

      // Clear any active lasso selection when switching modes
      if (mode !== "lasso") {
        setIsLassoSelecting(false);
        setLassoPath("");
        setLassoStartPoint(null);
      }

      // Clear any active area selection when switching modes
      if (mode !== "area") {
        setIsAreaSelecting(false);
        setAreaSelectionStart(null);
        setAreaSelectionEnd(null);
        setAreaSelectionRect(null);
      }
    },
    []
  );

  const toggleSelectionOptions = useCallback(() => {
    setShowSelectionOptions((prev) => !prev);
  }, []);

  // ==== API connections → graph transform ====

  // Palette UI handlers
  const togglePaletteLayout = useCallback(() => {
    const newLayout = paletteLayout === "expanded" ? "compact" : "expanded";
    setPaletteLayout(newLayout);
    localStorage.setItem("workflow-palette-layout", newLayout);
  }, [paletteLayout]);

  const togglePaletteCollapse = useCallback(() => {
    const newCollapsed = !paletteCollapsed;
    setPaletteCollapsed(newCollapsed);
    // Don't persist collapse state - always reset on page load
    // Don't reset palette mode when collapsing - preserve user's choice
  }, [paletteCollapsed]);

  // Helper function to get pin ID from handle
  const getPinIdFromHandle = useCallback(
    (node: Node, handle: string): string | null => {
      const pinMappings = (node.data as any).pinMappings;
      if (!pinMappings) return null;

      // Extract index from handle (e.g., "start-0" -> 0)
      const handleParts = handle.split("-");
      if (handleParts.length < 2) return null;

      const index = parseInt(handleParts[1]);
      if (isNaN(index)) return null;

      // Map handle prefix to pin type
      const handlePrefix = handleParts[0];
      let pinArray: any[] = [];

      switch (handlePrefix) {
        case "start":
          pinArray = pinMappings.trigger_pins || [];
          break;
        case "input":
          pinArray = pinMappings.input_pins || [];
          break;
        case "output":
          pinArray = pinMappings.output_pins || [];
          break;
        case "out":
          pinArray = pinMappings.next_pins || [];
          break;
        default:
          return null;
      }

      return pinArray[index]?.id || null;
    },
    []
  );

  const handleDeleteEdge = useCallback(
    async (edgeId: string) => {
      try {
        // Find the edge to get pin IDs
        const edge = edges.find((e) => e.id === edgeId);
        if (!edge) {
          toast.error("Connection not found");
          return;
        }

        // Record the action for undo/redo
        recordAction({
          type: "CONNECTION_DELETE",
          edge: edge,
        });

        // Get source and target nodes
        const sourceNode = nodes.find((n) => n.id === edge.source);
        const targetNode = nodes.find((n) => n.id === edge.target);

        if (!sourceNode || !targetNode) {
          toast.error("Source or target node not found");
          return;
        }

        // Get pin IDs from handles
        const sourcePinId = getPinIdFromHandle(
          sourceNode,
          edge.sourceHandle || ""
        );
        const targetPinId = getPinIdFromHandle(
          targetNode,
          edge.targetHandle || ""
        );

        if (!sourcePinId || !targetPinId) {
          toast.error("Could not find pin IDs for connection");
          return;
        }

        // Delete connection via API
        await workflowAPI.deleteConnection(
          workflowId,
          sourcePinId,
          targetPinId
        );

        // Remove edge from local state
        setEdges((eds) => eds.filter((edge) => edge.id !== edgeId));

        // Clean up history for the deleted connection
        cleanupHistoryForDeletedItem("connection", edgeId);

        toast.success("Connection deleted successfully");
      } catch (error) {
        console.error("Failed to delete connection:", error);
        toast.error("Failed to delete connection");
      }
    },
    [
      edges,
      nodes,
      getPinIdFromHandle,
      workflowAPI,
      workflowId,
      setEdges,
      recordAction,
    ]
  );

  const loadAgents = useCallback(
    async (forceReload = false) => {
      if (agentsLoading || (agentsLoaded && !forceReload)) return;

      setAgentsLoading(true);
      try {
        const agentsData = await dashboardService.getAgents();
        setAgents(agentsData);
        setAgentsLoaded(true);
      } catch (error) {
        console.error("Failed to load agents:", error);
        toast.error("Failed to load agents");
      } finally {
        setAgentsLoading(false);
      }
    },
    [dashboardService, agentsLoading, agentsLoaded]
  );

  const loadAgentWorkflows = useCallback(
    async (agentId: string) => {
      if (!agentId) {
        setAgentWorkflows([]);
        return;
      }

      setAgentWorkflowsLoading(true);
      try {
        const workflows = await workflowAPI.getAgentWorkflows(agentId);
        const convertedWorkflows = workflows.map((workflow) => ({
          id: workflow.workflow_id,
          name: workflow.name,
          description: workflow.description || "No description available",
        }));
        setAgentWorkflows(convertedWorkflows);
      } catch (error) {
        console.error("Failed to load agent workflows:", error);
        toast.error("Failed to load workflows for selected agent");
        setAgentWorkflows([]);
      } finally {
        setAgentWorkflowsLoading(false);
      }
    },
    [workflowAPI]
  );

  const loadWorkflows = useCallback(
    async (forceReload = false) => {
      if (workflowsLoading || (workflowsLoaded && !forceReload)) return;

      setWorkflowsLoading(true);
      try {
        const agentWorkflows = await workflowAPI.getAgentWorkflows(
          agentId || workflowId
        );
        const convertedWorkflows = agentWorkflows.map((workflow) => ({
          id: workflow.workflow_id,
          name: workflow.name,
          description: workflow.description || "No description available",
        }));
        setWorkflows(convertedWorkflows);
        setWorkflowsLoaded(true);
      } catch (error) {
        console.error("Failed to load workflows:", error);
        toast.error("Failed to load workflows");
      } finally {
        setWorkflowsLoading(false);
      }
    },
    [workflowAPI, agentId, workflowId, workflowsLoading, workflowsLoaded]
  );

  const togglePaletteMode = useCallback(() => {
    if (paletteCollapsed) return; // Do nothing if collapsed
    const newMode = paletteMode === "nodes" ? "workflows" : "nodes";
    setPaletteMode(newMode);
    localStorage.setItem("workflow-palette-mode", newMode);

    // Load workflows when switching to workflows mode (use cache if available)
    if (newMode === "workflows") {
      loadWorkflows();
    }
  }, [paletteMode, paletteCollapsed, loadWorkflows]);

  // Clear collapse preference when component unmounts
  useEffect(() => {
    return () => {
      localStorage.removeItem("workflow-palette-collapsed");
    };
  }, []);

  // Clipboard expiry management
  useEffect(() => {
    if (!clipboard) return;

    const interval = setInterval(() => {
      if (!isClipboardValid()) {
        clearClipboard();
        toast.info("Clipboard data has expired");
      }
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [clipboard, isClipboardValid, clearClipboard]);

  // Close selection options when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (showSelectionOptions) {
        const target = event.target as HTMLElement;
        if (!target.closest(".selection-dropdown")) {
          setShowSelectionOptions(false);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showSelectionOptions]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle shortcuts when not typing in input fields
      const target = e.target as HTMLElement;
      const isInputField =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.contentEditable === "true" ||
        target.closest('[contenteditable="true"]');

      if (isInputField) {
        return; // Don't prevent default for input fields
      }

      // Clipboard shortcuts
      if (e.ctrlKey || e.metaKey) {
        if (e.key === "c" && selectedNodes.length > 0) {
          e.preventDefault();
          handleCopy();
        } else if (e.key === "x" && selectedNodes.length > 0) {
          e.preventDefault();
          handleCut();
        } else if (e.key === "v" && clipboard && isClipboardValid()) {
          e.preventDefault();
          handlePaste();
        } else if (
          e.key === "z" &&
          !e.shiftKey &&
          isKeyboardShortcutsEnabled &&
          !isDebugMode
        ) {
          // Undo (Ctrl+Z) - only if keyboard shortcuts enabled and not in debug mode
          e.preventDefault();
          handleUndo();
        } else if (
          (e.key === "y" || (e.key === "z" && e.shiftKey)) &&
          isKeyboardShortcutsEnabled &&
          !isDebugMode
        ) {
          // Redo (Ctrl+Y or Ctrl+Shift+Z) - only if keyboard shortcuts enabled and not in debug mode
          e.preventDefault();
          handleRedo();
        }
      } else if (e.key === "Escape") {
        if (isPasteMode) {
          e.preventDefault();
          setIsPasteMode(false);
          toast.info("Paste mode cancelled");
        } else if (showSelectionOptions) {
          e.preventDefault();
          setShowSelectionOptions(false);
        } else if (isAreaSelecting) {
          e.preventDefault();
          setIsAreaSelecting(false);
          setAreaSelectionStart(null);
          setAreaSelectionEnd(null);
          setAreaSelectionRect(null);
          setSelectionMode("normal");
          toast.info("Area selection cancelled - switched to normal mode");
        }
      } else if (e.key === "s" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        toggleSelectionOptions();
      }

      if (e.key === "g" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        togglePaletteLayout();
      } else if (e.key === "[" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setPaletteCollapsed(true);
      } else if (e.key === "]" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setPaletteCollapsed(false);
      } else if (e.key === "Delete" && selectedEdgeId) {
        // Delete selected connection when Delete key is pressed
        e.preventDefault();
        handleDeleteEdge(selectedEdgeId);
        setSelectedEdgeId(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    togglePaletteLayout,
    selectedNodes,
    clipboard,
    isClipboardValid,
    handleCopy,
    handleCut,
    handlePaste,
    isPasteMode,
    showSelectionOptions,
    toggleSelectionOptions,
    handleUndo,
    handleRedo,
    isKeyboardShortcutsEnabled,
    isDebugMode,
    selectedEdgeId,
    handleDeleteEdge,
  ]);

  // Build graph from workflow nodes and connections
  function buildGraphFromWorkflowData(
    workflowNodes: ApiWorkflowNode[],
    connections: ApiConnection[],
    nodeTypes: ApiNodeType[]
  ) {
    // Create nodes with proper positions and pin data
    const nodes: Node<WorkflowNodeData>[] = workflowNodes.map(
      (workflowNode) => {
        const nodeType = nodeTypes.find(
          (nt) => nt.id === workflowNode.nodeType
        );
        const paletteNode = nodeTypes.find(
          (nt) => nt.id === workflowNode.nodeType
        );

        // Extract pin names for the node with proper type handling
        const inputPins = (workflowNode.pins.input_pins || []).map((pin) => ({
          name: pin.name,
          id: pin.id,
        }));
        const outputPins = (workflowNode.pins.output_pins || []).map((pin) => ({
          name: pin.name,
          id: pin.id,
        }));
        const nextPins = (workflowNode.pins.next_pins || []).map((pin) => ({
          name: pin.name,
          id: pin.id,
        }));
        const triggerPins = (workflowNode.pins.trigger_pins || []).map(
          (pin) => ({ name: pin.name, id: pin.id })
        );

        // Debug: Check if label contains position data
        const nodeLabel = workflowNode.label;
        if (typeof nodeLabel === "object" && nodeLabel !== null) {
          console.warn(`Node ${workflowNode.id} has object label:`, nodeLabel);
        }

        // Sanitize configuration to prevent position objects from being rendered
        const sanitizeConfiguration = (config: any): any => {
          if (!config || typeof config !== "object") return config;
          const sanitized = { ...config };
          for (const key in sanitized) {
            if (typeof sanitized[key] === "object" && sanitized[key] !== null) {
              // Check if it's a position object
              if (
                sanitized[key].x !== undefined &&
                sanitized[key].y !== undefined
              ) {
                console.warn(
                  `Found position object in configuration field '${key}':`,
                  sanitized[key]
                );
                sanitized[
                  key
                ] = `Position(${sanitized[key].x}, ${sanitized[key].y})`;
              }
            }
          }
          return sanitized;
        };

        return {
          id: workflowNode.id,
          type: workflowNode.nodeType, // Use the actual node type, not 'turbo'
          position: { x: workflowNode.nodeData.x, y: workflowNode.nodeData.y },
          data: {
            label:
              typeof workflowNode.label === "string"
                ? workflowNode.label
                : String(workflowNode.label || "Node"),
            nodeType: workflowNode.nodeType,
            description: nodeType?.description || "",
            category: getNodeCategory(nodeType?.module || ""),
            inputPins: inputPins,
            outputPins: outputPins,
            nextPins: nextPins, // Map next_pins to nextPins for consistency
            outPins: nextPins, // Map next_pins to outPins for compatibility
            triggerPins: triggerPins, // Add trigger pins from API
            configuration: sanitizeConfiguration(
              workflowNode.configuration || {}
            ),
            fields: sanitizeConfiguration(workflowNode.configuration || {}),
            // Store pin mappings for connection handling
            pinMappings: {
              input_pins: workflowNode.pins.input_pins || [],
              output_pins: workflowNode.pins.output_pins || [],
              next_pins: workflowNode.pins.next_pins || [],
              trigger_pins: workflowNode.pins.trigger_pins || [],
            },
          },
        } satisfies Node<WorkflowNodeData>;
      }
    );

    // Create edges from connections using pin IDs
    const edges: Edge[] = connections
      .map((connection) => {
        // Find the source and target nodes
        const sourceNode = nodes.find((n) => n.id === connection.source_node);
        const targetNode = nodes.find(
          (n) => n.id === connection.destination_node
        );

        if (!sourceNode || !targetNode) {
          console.warn("Connection references non-existent node:", connection);
          return null;
        }

        // Find the pin names from the pin mappings
        const sourcePinMapping = sourceNode.data.pinMappings;
        const targetPinMapping = targetNode.data.pinMappings;

        let sourceHandle = "";
        let targetHandle = "";

        // Find source pin name by ID and get its index
        if (
          sourcePinMapping?.output_pins &&
          Array.isArray(sourcePinMapping.output_pins)
        ) {
          const outputPinIndex = sourcePinMapping.output_pins.findIndex(
            (p: any) => p.id === connection.source_pin
          );
          if (outputPinIndex !== -1) {
            sourceHandle = `output-${outputPinIndex}`;
          }
        }
        if (
          sourcePinMapping?.next_pins &&
          Array.isArray(sourcePinMapping.next_pins)
        ) {
          const nextPinIndex = sourcePinMapping.next_pins.findIndex(
            (p: any) => p.id === connection.source_pin
          );
          if (nextPinIndex !== -1) {
            sourceHandle = `out-${nextPinIndex}`;
          }
        }
        if (
          sourcePinMapping?.trigger_pins &&
          Array.isArray(sourcePinMapping.trigger_pins)
        ) {
          const triggerPinIndex = sourcePinMapping.trigger_pins.findIndex(
            (p: any) => p.id === connection.source_pin
          );
          if (triggerPinIndex !== -1) {
            sourceHandle = `start-${triggerPinIndex}`;
          }
        }

        // Find target pin name by ID and get its index
        if (
          targetPinMapping?.input_pins &&
          Array.isArray(targetPinMapping.input_pins)
        ) {
          const inputPinIndex = targetPinMapping.input_pins.findIndex(
            (p: any) => p.id === connection.destination_pin
          );
          if (inputPinIndex !== -1) {
            targetHandle = `input-${inputPinIndex}`;
          }
        }
        if (
          targetPinMapping?.trigger_pins &&
          Array.isArray(targetPinMapping.trigger_pins)
        ) {
          const triggerPinIndex = targetPinMapping.trigger_pins.findIndex(
            (p: any) => p.id === connection.destination_pin
          );
          if (triggerPinIndex !== -1) {
            targetHandle = `start-${triggerPinIndex}`;
          }
        }

        return {
          id: connection.id,
          source: connection.source_node,
          target: connection.destination_node,
          sourceHandle,
          targetHandle,
          type: "turbo",
          animated: false, // Animation will be controlled by TurboEdge component
          data: {
            label: "",
            // Preserve server data so undo/redo can access pin IDs
            serverData: connection,
            isDebugMode,
            debugState:
              debugState.connectionStates?.[connection.id] || "pending",
            editorMode,
            isConnectedToSelected:
              selectedNodes.length > 0
                ? selectedNodes.length === 1
                  ? // Single node: highlight all connections to/from that node
                    selectedNodes.some(
                      (node) => node.id === connection.source_node
                    ) ||
                    selectedNodes.some(
                      (node) => node.id === connection.destination_node
                    )
                  : // Multiple nodes: only highlight connections between selected nodes
                    selectedNodes.some(
                      (node) => node.id === connection.source_node
                    ) &&
                    selectedNodes.some(
                      (node) => node.id === connection.destination_node
                    )
                : false,
            isActiveInDebug:
              debugState.connectionStates?.[connection.id] === "active",
            isActivatedThisSession:
              debugState.activatedConnectors?.has(connection.id) || false,
          },
        } as any;
      })
      .filter(Boolean) as Edge[]; // Remove null connections

    return { nodes, edges };
  }

  // Convert notes to ReactFlow nodes
  const convertNotesToNodes = useCallback((notes: any[]): Node[] => {
    return notes.map((note) => {
      const position = note.data?.position
        ? { x: note.data.position.x, y: note.data.position.y }
        : note.data?.x != null && note.data?.y != null
        ? { x: note.data.x, y: note.data.y }
        : { x: 0, y: 0 };

      return {
        id: note.id,
        type: "note",
        position,
        data: {
          title: note.title || "Untitled",
          content: note.content || "",
          bgcolor: note.data?.bgcolor,
          color: note.data?.color,
          width: note.data?.width,
          height: note.data?.height,
          noteId: note.id, // Store backend note ID
        },
        draggable: true,
        selectable: true,
        connectable: false, // Notes don't have connections
      } as Node;
    });
  }, []);

  // Note handlers - defined early so they can be used in onNodeDragStop
  const handleNoteUpdate = useCallback(
    async (
      noteId: string,
      position: { x: number; y: number },
      content?: string
    ) => {
      try {
        const note = notes.find((n) => n.id === noteId);
        if (!note) {
          console.warn("Note not found:", noteId);
          return;
        }

        // Use provided content or existing content
        const updatedContent =
          content !== undefined ? content : note.content || "";

        // Update local notes state FIRST (optimistic update)
        setNotes((prevNotes) =>
          prevNotes.map((n) =>
            n.id === noteId
              ? {
                  ...n,
                  content: updatedContent,
                  data: {
                    ...n.data,
                    position: { x: position.x, y: position.y },
                  },
                }
              : n
          )
        );

        // Update the node in ReactFlow
        setNodes((prevNodes) =>
          prevNodes.map((n) =>
            n.id === noteId && n.type === "note"
              ? {
                  ...n,
                  position,
                  data: {
                    ...n.data,
                    content: updatedContent,
                  },
                }
              : n
          )
        );

        // Then call API in background (non-blocking)
        workflowAPI
          .updateNote(workflowId, noteId, updatedContent, position)
          .catch((error) => {
            console.error("Failed to update note:", error);
            toast.error("Failed to update note");
          });
      } catch (error) {
        console.error("Failed to update note:", error);
        toast.error("Failed to update note");
      }
    },
    [notes, workflowId, workflowAPI, setNodes]
  );

  const handleNoteDelete = useCallback(
    async (noteId: string) => {
      try {
        // Optimistic update - remove from UI immediately
        setNotes((prevNotes) => prevNotes.filter((n) => n.id !== noteId));

        // Remove from nodes
        setNodes((prevNodes) => prevNodes.filter((n) => n.id !== noteId));

        // Call API in background
        await workflowAPI.deleteNote(workflowId, noteId);
        toast.success("Note deleted successfully");
      } catch (error) {
        console.error("Failed to delete note:", error);
        toast.error("Failed to delete note");
        // Optionally refresh notes to revert optimistic update
        try {
          const updatedNotes = await workflowAPI.getNotes(workflowId);
          setNotes(updatedNotes);
          const noteNodes = convertNotesToNodes(updatedNotes);
          setNodes((prevNodes) => {
            const nonNoteNodes = prevNodes.filter((n) => n.type !== "note");
            return [...nonNoteNodes, ...noteNodes];
          });
        } catch (refreshError) {
          console.error("Failed to refresh notes:", refreshError);
        }
      }
    },
    [workflowId, workflowAPI, convertNotesToNodes, setNodes]
  );

  const handleCreateNotes = useCallback(async () => {
    try {
      console.log("WorkflowId:", workflowId);
      const res = await workflowAPI.createNotes(workflowId);
      toast.success("Notes created!");

      // Refresh notes after creation
      const updatedNotes = await workflowAPI.getNotes(workflowId);
      setNotes(updatedNotes);

      // Convert new note to node and add to nodes
      const newNoteNodes = convertNotesToNodes(updatedNotes);
      const existingNoteIds = new Set(
        nodes.filter((n) => n.type === "note").map((n) => n.id)
      );
      const notesToAdd = newNoteNodes.filter((n) => !existingNoteIds.has(n.id));

      if (notesToAdd.length > 0) {
        setNodes((prevNodes) => [...prevNodes, ...notesToAdd]);
      }
    } catch (err) {
      toast.error("Failed to create notes");
    }
  }, [workflowId, workflowAPI, convertNotesToNodes, nodes, setNodes]);

  // Load workflow by id using the workflow service
  const loadWorkflowById = useCallback(
    async (workflowId: string) => {
      try {
        setIsWorkflowLoading(true);
        console.log("Loading workflow:", workflowId);

        // load workflow (existing)
        const {
          nodeTypes: apiNodeTypes,
          workflowNodes,
          connections,
        } = await workflowAPI.loadWorkflowById(workflowId);

        // load notes here (new)
        let loadedNotes: any[] = [];
        try {
          loadedNotes = await workflowAPI.getNotes(workflowId);
          console.log(loadedNotes, "Verify Loaded Notes");
          setNotes(loadedNotes);
        } catch (noteErr) {
          console.warn("Failed to load notes:", noteErr);
          setNotes([]);
        }

        // existing: store nodeTypes
        setNodeTypes(apiNodeTypes);

        // build graph and set nodes/edges
        const { nodes: builtNodes, edges: builtEdges } =
          buildGraphFromWorkflowData(workflowNodes, connections, apiNodeTypes);

        // Convert notes to nodes and merge with regular nodes
        const noteNodes = convertNotesToNodes(loadedNotes);
        const allNodes = [...builtNodes, ...noteNodes];

        setNodes(allNodes);
        setEdges(builtEdges);

        // snapshot etc...
        try {
          snapshotInitialWorkflow(workflowId, allNodes, builtEdges);
        } catch {}

        // init originalPositions (include note nodes)
        const initialPositions: Record<string, { x: number; y: number }> = {};
        allNodes.forEach((node) => {
          initialPositions[node.id] = {
            x: node.position.x,
            y: node.position.y,
          };
        });
        setOriginalPositions(initialPositions);
        setTimeout(() => {
          fitView({ padding: 0.1, duration: 500 });
        }, 100);
        console.log("Workflow loaded successfully");
      } catch (e) {
        console.error("Failed to load workflow", e);
        toast.error("Failed to load workflow");
        setNodes([]);
        setEdges([]);
        setNotes([]);
      } finally {
        setIsWorkflowLoading(false);
        setPaletteMode("nodes");
        localStorage.setItem("workflow-palette-mode", "nodes");
      }
    },
    [setNodes, setEdges, workflowAPI]
  );

  // Assign to ref after definition so earlier-declared callbacks can use it safely
  useEffect(() => {
    loadWorkflowByIdRef.current = loadWorkflowById;
  }, [loadWorkflowById]);

  // Load workflow when component mounts with workflowId prop
  useEffect(() => {
    if (workflowId) {
      console.log("WorkflowEditor mounted with workflowId:", workflowId);
      void loadWorkflowById(workflowId);
    }
  }, [workflowId, loadWorkflowById]);

  // Clear undo/redo history when workflow changes
  useEffect(() => {
    if (workflowId) {
      clearHistory();
    }
  }, [workflowId, clearHistory]);

  // Clear undo/redo history on component unmount
  useEffect(() => {
    return () => {
      clearHistory();
    };
  }, [clearHistory]);

  // Update current workflow name when workflowId changes
  useEffect(() => {
    if (workflowId) {
      const targetWorkflow = workflows.find((w) => w.id === workflowId);
      if (targetWorkflow) {
        setCurrentWorkflowName(targetWorkflow.name);
      }
    }
  }, [workflowId, workflows]);

  // Load workflows if user was previously viewing workflow list
  useEffect(() => {
    if (paletteMode === "workflows") {
      loadWorkflows();
    }
  }, [paletteMode, loadWorkflows]);

  // Load workflows in background when component mounts for immediate access
  useEffect(() => {
    // Load workflows in background when the workflow editor loads
    // This ensures workflows are available immediately when user opens WorkflowExecute node properties
    // or switches to workflows palette mode
    if (agentId || workflowId) {
      loadWorkflows();
    }
  }, [agentId, workflowId, loadWorkflows]);

  // Load agents on component mount
  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  // Cleanup localStorage when component unmounts
  useEffect(() => {
    return () => {
      // Clear node types cache when leaving the page
      workflowAPI.clearNodeTypesCache();
    };
  }, [workflowAPI]);

  // Sync selectedNode with updated nodes data
  useEffect(() => {
    if (selectedNode) {
      const updatedNode = nodes.find((node) => node.id === selectedNode.id);
      if (updatedNode && updatedNode !== selectedNode) {
        setSelectedNode(updatedNode);
      }
    }
  }, [nodes, selectedNodes]);

  // Update edges when selected node changes to update connector line highlighting
  useEffect(() => {
    setEdges((currentEdges) =>
      currentEdges.map((edge) => ({
        ...edge,
        data: {
          ...edge.data,
          isConnectedToSelected:
            selectedNodes.length > 0
              ? selectedNodes.length === 1
                ? // Single node: highlight all connections to/from that node
                  selectedNodes.some((node) => node.id === edge.source) ||
                  selectedNodes.some((node) => node.id === edge.target)
                : // Multiple nodes: only highlight connections between selected nodes
                  selectedNodes.some((node) => node.id === edge.source) &&
                  selectedNodes.some((node) => node.id === edge.target)
              : false,
        },
      }))
    );
  }, [selectedNodes]);

  // Update edges when editor mode changes
  useEffect(() => {
    setEdges((currentEdges) =>
      currentEdges.map((edge) => ({
        ...edge,
        data: {
          ...edge.data,
          editorMode,
        },
      }))
    );
  }, [editorMode]);

  // Update debug popup position when active node changes
  useEffect(() => {
    if (debugPopupNodeId && isDebugMode) {
      const node = nodes.find((n) => n.id === debugPopupNodeId);
      if (node) {
        setDebugPopupPosition({
          x: node.position.x + 300,
          y: node.position.y,
        });
      }
    }
  }, [debugPopupNodeId, isDebugMode, nodes]);

  // Update edges when debug state changes
  useEffect(() => {
    setEdges((currentEdges) =>
      currentEdges.map((edge) => ({
        ...edge,
        data: {
          ...edge.data,
          isActiveInDebug:
            isDebugMode && debugState.connectionStates?.[edge.id] === "active",
          isActivatedThisSession:
            (isDebugMode && debugState.activatedConnectors?.has(edge.id)) ||
            false,
          debugState: isDebugMode
            ? debugState.connectionStates?.[edge.id] || "pending"
            : "pending",
        },
      }))
    );
  }, [
    isDebugMode,
    debugState.actionStack,
    debugState.connectionStates,
    debugState.activatedConnectors,
  ]);

  // Close copy dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest("[data-copy-dropdown]")) {
        setShowCopyDropdown(false);
      }
    };

    if (showCopyDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showCopyDropdown]);

  // Handle node selection
  useOnSelectionChange({
    onChange: useCallback(({ nodes, edges }) => {
      setSelectedNodes(nodes);
      setSelectedEdges(edges);

      if (nodes.length === 1) {
        setSelectedNode(nodes[0]);
        // Don't open dialog on selection - only on double click
      } else if (nodes.length > 1) {
        // For multiple node selection, keep the first node as selectedNode for properties panel
        // but don't open the panel automatically
        setSelectedNode(nodes[0]);
        setIsPropertiesPanelOpen(false);
      } else {
        // No nodes selected
        setSelectedNode(null);
        setIsPropertiesPanelOpen(false);
      }
    }, []),
  });

  // Connection validation function
  const validateConnection = useCallback(
    (
      sourceNode: Node,
      targetNode: Node,
      sourceHandle: string,
      targetHandle: string
    ): boolean => {
      // Get pin types from handle IDs
      const getPinType = (
        handle: string
      ): "trigger" | "input" | "output" | "next" => {
        if (handle.startsWith("start-")) return "trigger";
        if (handle.startsWith("input-")) return "input";
        if (handle.startsWith("output-")) return "output";
        if (handle.startsWith("out-")) return "next";
        return "input"; // fallback
      };

      const sourcePinType = getPinType(sourceHandle);
      const targetPinType = getPinType(targetHandle);

      // Validation rules:
      // 1. next pins can only connect with trigger pins
      // 2. output pins can only connect with input pins
      if (sourcePinType === "next" && targetPinType !== "trigger") {
        toast.error("Next pins can only connect to trigger pins");
        return false;
      }

      if (sourcePinType === "output" && targetPinType !== "input") {
        toast.error("Output pins can only connect to input pins");
        return false;
      }

      // Prevent self-connections
      if (sourceNode.id === targetNode.id) {
        toast.error("Cannot connect a node to itself");
        return false;
      }

      return true;
    },
    []
  );

  const onConnect = useCallback(
    async (params: Connection) => {
      if (
        !params.source ||
        !params.target ||
        !params.sourceHandle ||
        !params.targetHandle
      ) {
        return;
      }

      // Find the source and target nodes
      const sourceNode = nodes.find((n) => n.id === params.source);
      const targetNode = nodes.find((n) => n.id === params.target);

      if (!sourceNode || !targetNode) {
        toast.error("Source or target node not found");
        return;
      }

      // Validate the connection
      if (
        !validateConnection(
          sourceNode,
          targetNode,
          params.sourceHandle,
          params.targetHandle
        )
      ) {
        return;
      }

      try {
        // Get the actual pin IDs from the node data
        const sourcePinId = getPinIdFromHandle(sourceNode, params.sourceHandle);
        const targetPinId = getPinIdFromHandle(targetNode, params.targetHandle);

        if (!sourcePinId || !targetPinId) {
          toast.error("Could not find pin IDs for connection");
          return;
        }

        // Create connection via API
        const connectionData = await workflowAPI.createConnection(
          workflowId,
          params.source,
          sourcePinId,
          params.target,
          targetPinId
        );

        // Create the edge with server data
        const newEdge: Edge = {
          id: connectionData.id,
          source: params.source,
          target: params.target,
          sourceHandle: params.sourceHandle,
          targetHandle: params.targetHandle,
          type: "turbo",
          animated: false, // Animation will be controlled by TurboEdge component
          style: { strokeWidth: 2 },
          data: {
            serverData: connectionData,
            isDebugMode,
            debugState:
              debugState.connectionStates?.[connectionData.id] || "pending",
            editorMode,
            isConnectedToSelected:
              selectedNodes.length > 0
                ? selectedNodes.length === 1
                  ? // Single node: highlight all connections to/from that node
                    selectedNodes.some((node) => node.id === params.source) ||
                    selectedNodes.some((node) => node.id === params.target)
                  : // Multiple nodes: only highlight connections between selected nodes
                    selectedNodes.some((node) => node.id === params.source) &&
                    selectedNodes.some((node) => node.id === params.target)
                : false,
            isActiveInDebug:
              debugState.connectionStates?.[connectionData.id] === "active",
            isActivatedThisSession:
              debugState.activatedConnectors?.has(connectionData.id) || false,
          },
        };

        setEdges((eds) => [...eds, newEdge]);

        // Record the action for undo/redo
        recordAction({
          type: "CONNECTION_CREATE",
          edge: newEdge,
        });

        toast.success("Connection created successfully");
      } catch (error) {
        console.error("Failed to create connection:", error);
        toast.error("Failed to create connection");
      }
    },
    [
      setEdges,
      nodes,
      validateConnection,
      getPinIdFromHandle,
      workflowAPI,
      workflowId,
      recordAction,
    ]
  );

  const onDrop = useCallback(
    async (event: React.DragEvent) => {
      event.preventDefault();

      if (!reactFlowWrapper.current) return;

      const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
      const type = draggedNodeType;

      if (typeof type === "undefined" || !type) {
        return;
      }

      const position = screenToFlowPosition({
        x: event.clientX - reactFlowBounds.left,
        y: event.clientY - reactFlowBounds.top,
      });

      try {
        // First, create the node via API
        const createdNode = await workflowAPI.createNode(workflowId, type);

        // Get node type data for initialization
        const nodeTypeData = nodeTypes.find((nt) => nt.id === type);

        // Create the node with API response data
        const newNode: Node = {
          id: createdNode.id,
          type,
          position: {
            x: createdNode.nodeData?.x || position.x,
            y: createdNode.nodeData?.y || position.y,
          },
          data: {
            label: createdNode.label,
            description: nodeTypeData?.description || "",
            nodeType: createdNode.nodeType,
            category: getNodeCategory(nodeTypeData?.module || ""),
            // Use pins from server response
            inputPins:
              createdNode.pins?.input_pins?.map((pin) => ({
                name: pin.name,
                id: pin.id,
              })) || [],
            outputPins:
              createdNode.pins?.output_pins?.map((pin) => ({
                name: pin.name,
                id: pin.id,
              })) || [],
            outPins:
              createdNode.pins?.next_pins?.map((pin) => ({
                name: pin.name,
                id: pin.id,
              })) || [],
            triggerPins:
              createdNode.pins?.trigger_pins?.map((pin) => ({
                name: pin.name,
                id: pin.id,
              })) || [],
            // Store pin mappings for connection handling (use server data)
            pinMappings: {
              input_pins: createdNode.pins?.input_pins || [],
              output_pins: createdNode.pins?.output_pins || [],
              next_pins: createdNode.pins?.next_pins || [],
              trigger_pins: createdNode.pins?.trigger_pins || [],
            },
            // Initialize fields from API data
            fields:
              nodeTypeData?.fields?.reduce((acc, field) => {
                acc[field.id] = "";
                return acc;
              }, {} as Record<string, string>) || {},
            // Store server data
            serverData: createdNode,
          },
        };

        setNodes((nds) => nds.concat(newNode));
        setDraggedNodeType(null);

        // Initialize position tracking for the new node
        updateOriginalPosition(createdNode.id, newNode.position);

        // Snapshot node addition
        try {
          snapshotNodeAdded(workflowId, newNode);
        } catch {}

        // Record the action for undo/redo
        recordAction({
          type: "NODE_CREATE",
          nodeId: createdNode.id,
          node: newNode,
        });

        toast.success("Node created successfully");
      } catch (error) {
        console.error("Failed to create node:", error);
        toast.error("Failed to create node");
      }
    },
    [
      draggedNodeType,
      screenToFlowPosition,
      setNodes,
      workflowAPI,
      workflowId,
      nodeTypes,
      recordAction,
      updateOriginalPosition,
    ]
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onNodeDragStart = useCallback(
    (event: React.DragEvent, nodeType: string) => {
      setDraggedNodeType(nodeType);
    },
    []
  );

  const onNodeDragStop = useCallback(
    async (event: React.MouseEvent, node: Node) => {
      try {
        // Handle note nodes differently
        if (node.type === "note") {
          const noteData = node.data as any;
          const noteId = noteData.noteId || node.id;

          // Update note position
          await handleNoteUpdate(noteId, node.position);
          return;
        }

        // Check if position has changed significantly
        if (hasPositionChanged(node.id, node.position)) {
          const oldPosition = originalPositions[node.id] || { x: 0, y: 0 };

          // Record the action for undo/redo
          recordAction({
            type: "NODE_MOVE",
            nodeId: node.id,
            oldPosition,
            newPosition: node.position,
          });

          // Update the original position
          updateOriginalPosition(node.id, node.position);
        }

        // Update node position on server using full node update
        await workflowAPI.updateNode(workflowId, {
          id: node.id,
          workflow_id: workflowId,
          label: String((node.data as any).label || ""),
          nodeData: {
            x: node.position.x,
            y: node.position.y,
          },
          nodeType: node.type || node.data?.nodeType,
          pins: {
            input_pins: (node.data as any)?.pinMappings?.input_pins || [],
            output_pins: (node.data as any)?.pinMappings?.output_pins || [],
            next_pins: (node.data as any)?.pinMappings?.next_pins || [],
            trigger_pins: (node.data as any)?.pinMappings?.trigger_pins || [],
          },
        });
      } catch (error) {
        console.error("Failed to update node position:", error);
        toast.error("Failed to save node position");
      }
    },
    [
      workflowAPI,
      workflowId,
      hasPositionChanged,
      originalPositions,
      recordAction,
      updateOriginalPosition,
      handleNoteUpdate,
    ]
  );

  const handleWorkflowSwitch = useCallback(
    async (newWorkflowId: string) => {
      if (newWorkflowId === workflowId) {
        toast.info("Already viewing this workflow");
        return;
      }

      try {
        // Clear undo/redo history before switching workflows
        await clearHistory();

        // Find the workflow name for the toast message
        const targetWorkflow = workflows.find((w) => w.id === newWorkflowId);
        const workflowTitle = targetWorkflow?.name || "Unknown Workflow";

        // Update the current workflow name
        setCurrentWorkflowName(workflowTitle);

        // Show switching message with workflow title
        toast.success(`Switching to workflow: ${workflowTitle}`);

        // Navigate to the new workflow
        navigate(`/agent/${agentId}/workflow/${newWorkflowId}`);
      } catch (error) {
        console.error("Failed to switch workflow:", error);
        toast.error("Failed to switch workflow");
      }
    },
    [workflowId, agentId, navigate, workflows, clearHistory]
  );

  const handleCreateWorkflow = useCallback(async () => {
    if (!newWorkflowName.trim()) {
      toast.error("Please enter a workflow name");
      return;
    }

    setCreatingWorkflow(true);
    try {
      // TODO: Implement actual workflow creation API call
      // For now, just show success and refresh the list
      toast.success(`Workflow "${newWorkflowName}" created successfully`);

      // Reset form
      setNewWorkflowName("");
      setNewWorkflowDescription("");
      setShowNewWorkflowDialog(false);

      // Reload workflows list
      await loadWorkflows(true);
    } catch (error) {
      console.error("Failed to create workflow:", error);
      toast.error("Failed to create workflow");
    } finally {
      setCreatingWorkflow(false);
    }
  }, [newWorkflowName, loadWorkflows]);

  const confirmDeleteWorkflow = useCallback(
    (workflowIdToDelete: string, workflowName: string) => {
      if (workflowIdToDelete === workflowId) {
        toast.error("Cannot delete the currently active workflow");
        return;
      }

      setWorkflowToDelete({ id: workflowIdToDelete, name: workflowName });
      setIsWorkflowDeleteDialogOpen(true);
    },
    [workflowId]
  );

  const handleDeleteWorkflow = useCallback(async () => {
    if (!workflowToDelete) return;

    try {
      setIsDeletingWorkflow(true);
      // Call the actual delete workflow API
      await workflowAPI.deleteWorkflow(agentId, workflowToDelete.id);
      toast.success(`Workflow "${workflowToDelete.name}" deleted successfully`);

      // Reload workflows list
      await loadWorkflows(true);
      setIsWorkflowDeleteDialogOpen(false);
      setWorkflowToDelete(null);
    } catch (error) {
      console.error("Failed to delete workflow:", error);
      toast.error("Failed to delete workflow");
    } finally {
      setIsDeletingWorkflow(false);
    }
  }, [workflowToDelete, loadWorkflows, workflowAPI, agentId]);

  // Process debug data to extract active/visited nodes and connections
  const processDebugData = (debugData: any) => {
    const actionStack = debugData.action_stack || [];
    const connectionStates: Record<
      string,
      "pending" | "active" | "completed" | "error"
    > = {};
    const activatedConnectors = new Set<string>();
    const visitedNodeIds = new Set<string>();
    const nextTargets = new Set<string>();

    // Process action stack to find active and visited nodes
    actionStack.forEach((action: any) => {
      if (action.type === "connection" && action.id) {
        connectionStates[action.id] = "active";
        activatedConnectors.add(action.id);
        visitedNodeIds.add(action.source_node);
        visitedNodeIds.add(action.destination_node);
      }
    });

    // Active node is the destination of the FIRST action (IMPORTANT CHANGE)
    const activeNodeId =
      actionStack.length > 0 ? actionStack[0].destination_node : null;

    // Find next targets (new destinations in latest action_stack)
    if (
      debugState.actionStack &&
      actionStack.length > debugState.actionStack.length
    ) {
      const newActions = actionStack.slice(debugState.actionStack.length);
      newActions.forEach((action: any) => {
        if (action.type === "connection" && action.destination_node) {
          nextTargets.add(action.destination_node);
        }
      });
    }

    return {
      actionStack,
      activeNodeId,
      visitedNodeIds,
      connectionStates,
      activatedConnectors,
      nextTargets,
    };
  };

  // Debug API functions
  const startDebug = async () => {
    if (!workflowId) {
      toast.error("Workflow ID is required for debugging");
      return;
    }

    setIsDebugLoading(true);
    setIsExecutionCompleted(false); // Reset execution completed state on restart
    try {
      const debugData = await workflowAPI.startDebug(
        workflowId,
        agentId || workflowId
      );

      // Process debug data according to new API response format
      const {
        actionStack,
        activeNodeId,
        visitedNodeIds,
        connectionStates,
        activatedConnectors,
        nextTargets,
      } = processDebugData(debugData);

      setDebugState({
        currentStateId: debugData.id,
        activeNodes: new Set(activeNodeId ? [activeNodeId] : []),
        visitedNodes: visitedNodeIds,
        nodeStates: {},
        connectionStates,
        pinValues: debugData.nodes || {},
        activatedConnectors,
        actionStack,
        activeNodeId,
        visitedNodeIds,
      });

      setNextTargetNodes(nextTargets);
      setDebugPanelNodeId(activeNodeId);

      setIsDebugMode(true);
      setEditorMode("debug"); // Rule 3.2: Switch to debug mode

      // Close properties dialog and open debug popup
      setIsPropertiesPanelOpen(false);
      setDebugPopupOpen(false); // Don't auto-open overlay
      setDebugPopupNodeId(null);

      toast.success("Debug session started");
    } catch (error) {
      console.error("Failed to start debug session:", error);
      toast.error("Failed to start debug session");
    } finally {
      setIsDebugLoading(false);
    }
  };

  const nextDebugStep = async () => {
    if (!debugState.currentStateId) {
      toast.error("No active debug session");
      return;
    }

    setIsDebugLoading(true);
    try {
      const debugData = await workflowAPI.nextDebugStep(
        workflowId,
        debugState.currentStateId,
        agentId
      );

      // Process new debug data
      const {
        actionStack,
        activeNodeId,
        visitedNodeIds,
        connectionStates,
        activatedConnectors,
        nextTargets,
      } = processDebugData(debugData);

      setDebugState((prev) => ({
        ...prev,
        currentStateId: debugData.id,
        activeNodes: new Set(activeNodeId ? [activeNodeId] : []),
        visitedNodes: visitedNodeIds,
        connectionStates,
        pinValues: debugData.nodes || {},
        activatedConnectors,
        actionStack,
        activeNodeId,
        visitedNodeIds,
      }));

      setNextTargetNodes(nextTargets);

      // Update debug popup to show new active node
      if (!debugPopupDragged) {
        setDebugPopupNodeId(activeNodeId);
      }
      setDebugPanelNodeId(activeNodeId);
      toast.success("Debug step completed");
    } catch (error) {
      setIsExecutionCompleted(true);
      console.error(
        "Failed to execute next debug step:",
        error?.response?.data?.message
      );
      // toast.success(
      //   'Execution Completed'
      // );
    } finally {
      setIsDebugLoading(false);
    }
  };

  const cancelDebug = () => {
    // Stop auto-execution if running
    shouldContinueAutoRunRef.current = false;
    setIsAutoRunning(false);

    setIsDebugMode(false);
    setEditorMode("edit"); // Rule 3.5: Reset to edit mode
    setDebugPopupOpen(false);
    setDebugPopupNodeId(null);
    setDebugPopupDragged(false);
    setDebugPanelNodeId(null);
    setNextTargetNodes(new Set());
    setSessionCache({
      visitedNodes: new Set(),
      activeConnection: null,
      nodeDebugValues: new Map(),
    });
    setIsExecutionCompleted(false);
    setDebugState({
      currentStateId: null,
      activeNodes: new Set(),
      visitedNodes: new Set(),
      nodeStates: {},
      connectionStates: {},
      pinValues: {},
      activatedConnectors: new Set(),
      actionStack: [],
      activeNodeId: null,
      visitedNodeIds: new Set(),
    });
    toast.info("Debug session cancelled");
  };

  const handleTestRun = () => {
    // Rule 3.1: Test Run switches to test-run mode with flowing gray lines
    setEditorMode("test-run");
    setIsDebugMode(true);

    // Auto-collapse sidebar during debug mode
    setPaletteCollapsed(true);
    setPaletteMode("nodes"); // Reset to nodes mode

    // Auto-close node properties dialog when debug starts
    setIsPropertiesPanelOpen(false);

    // Don't show debug popup until Start button is clicked
    setDebugPopupOpen(false);
    setDebugPopupNodeId(null);
    setDebugPanelNodeId(null);

    toast.info('Test run mode activated. Click "Start" to begin debugging.');
  };

  // Run All - Automatically execute all workflow steps
  const autoExecuteNextSteps = async (currentStateId: string) => {
    let stateId = currentStateId;

    while (shouldContinueAutoRunRef.current && !isExecutionCompleted) {
      // Small delay for animation visibility (300ms)
      await new Promise((resolve) => setTimeout(resolve, 300));

      if (!shouldContinueAutoRunRef.current) {
        toast.info("Auto-execution stopped");
        break;
      }

      setIsDebugLoading(true);

      try {
        const debugData = await workflowAPI.nextDebugStep(
          workflowId,
          stateId,
          agentId
        );

        // Process new debug data (same as nextDebugStep function)
        const {
          actionStack,
          activeNodeId,
          visitedNodeIds,
          connectionStates,
          activatedConnectors,
          nextTargets,
        } = processDebugData(debugData);

        setDebugState((prev) => ({
          ...prev,
          currentStateId: debugData.id,
          activeNodes: new Set(activeNodeId ? [activeNodeId] : []),
          visitedNodes: visitedNodeIds,
          connectionStates,
          pinValues: debugData.nodes || {},
          activatedConnectors,
          actionStack,
          activeNodeId,
          visitedNodeIds,
        }));

        // CRITICAL: Update edges with animation metadata immediately
        setEdges((currentEdges) =>
          currentEdges.map((edge) => {
            const isActivated = activatedConnectors.has(edge.id);
            const connectionState = connectionStates[edge.id] || "pending";

            return {
              ...edge,
              data: {
                ...edge.data,
                isActiveInDebug: connectionState === "active",
                isActivatedThisSession: isActivated,
                debugState: connectionState,
                editorMode: editorMode,
              },
            };
          })
        );

        setNextTargetNodes(nextTargets);
        if (!debugPopupDragged) {
          setDebugPopupNodeId(activeNodeId);
        }
        setDebugPanelNodeId(activeNodeId);

        stateId = debugData.id;
        setIsDebugLoading(false);
      } catch (error) {
        // Execution completed
        setIsExecutionCompleted(true);
        setIsDebugLoading(false);
        setIsAutoRunning(false);
        toast.success("Workflow execution completed!");
        break;
      }
    }

    setIsAutoRunning(false);
  };

  const handleRunAll = async () => {
    // Enter debug mode just like Test Run
    setEditorMode("test-run");
    setIsDebugMode(true);
    setPaletteCollapsed(true);
    setPaletteMode("nodes");
    setIsPropertiesPanelOpen(false);
    setDebugPopupOpen(false);
    setDebugPopupNodeId(null);
    setDebugPanelNodeId(null);

    // Start auto-execution
    setIsAutoRunning(true);
    shouldContinueAutoRunRef.current = true; // Reset ref to true

    toast.info("Run All mode activated. Automatically executing workflow...");

    // Call startDebug (same as Start button)
    if (!workflowId) {
      toast.error("Workflow ID is required");
      setIsAutoRunning(false);
      return;
    }

    setIsDebugLoading(true);
    setIsExecutionCompleted(false);

    try {
      const debugData = await workflowAPI.startDebug(
        workflowId,
        agentId || workflowId
      );

      // Process debug data (same as startDebug function)
      const {
        actionStack,
        activeNodeId,
        visitedNodeIds,
        connectionStates,
        activatedConnectors,
        nextTargets,
      } = processDebugData(debugData);

      setDebugState({
        currentStateId: debugData.id,
        activeNodes: new Set(activeNodeId ? [activeNodeId] : []),
        visitedNodes: visitedNodeIds,
        nodeStates: {},
        connectionStates,
        pinValues: debugData.nodes || {},
        activatedConnectors,
        actionStack,
        activeNodeId,
        visitedNodeIds,
      });

      // CRITICAL: Update edges with animation metadata immediately
      setEdges((currentEdges) =>
        currentEdges.map((edge) => {
          const isActivated = activatedConnectors.has(edge.id);
          const connectionState = connectionStates[edge.id] || "pending";

          return {
            ...edge,
            data: {
              ...edge.data,
              isActiveInDebug: connectionState === "active",
              isActivatedThisSession: isActivated,
              debugState: connectionState,
              editorMode: editorMode,
            },
          };
        })
      );

      setNextTargetNodes(nextTargets);
      setDebugPanelNodeId(activeNodeId);
      setIsDebugLoading(false);

      // Now automatically continue with next steps
      await autoExecuteNextSteps(debugData.id);
    } catch (error) {
      console.error("Failed to start auto-run:", error);
      toast.error("Failed to start auto-run");
      setIsAutoRunning(false);
      setIsDebugLoading(false);
    }
  };

  // Node property draft state to avoid live-updating the canvas while typing
  const [nodeDraft, setNodeDraft] = useState<any | null>(null);

  useEffect(() => {
    if (selectedNode) {
      try {
        setNodeDraft(JSON.parse(JSON.stringify(selectedNode.data)));
      } catch {
        setNodeDraft({ ...selectedNode.data });
      }
    } else {
      setNodeDraft(null);
    }
  }, [selectedNode?.id, isPropertiesPanelOpen]);

  // Sync selectedAgentId and load workflows when AgentExecute node is selected
  useEffect(() => {
    if (selectedNode && (selectedNode.type === "AgentExecute" || (selectedNode.data as any)?.nodeType === "AgentExecute")) {
      const nodeTypeId = (selectedNode.data as any)?.nodeType || selectedNode.type;
      const nodeTypeData = nodeTypes.find(
        (nt) => nt.id === nodeTypeId
      );
      const targetAgentField = nodeTypeData?.fields?.find(
        (f) => f.label === "Target Agent"
      );
      
      if (targetAgentField) {
        const currentFields = nodeDraft?.fields ||
          (selectedNode.data as any).fields || {};
        const agentIdValue = currentFields[targetAgentField.id] || "";
        
        if (agentIdValue && agentIdValue !== selectedAgentId) {
          setSelectedAgentId(agentIdValue);
          loadAgentWorkflows(agentIdValue);
        } else if (!agentIdValue && selectedAgentId) {
          setSelectedAgentId(null);
          setAgentWorkflows([]);
        }
      }
    } else if (selectedAgentId) {
      setSelectedAgentId(null);
      setAgentWorkflows([]);
    }
  }, [selectedNode?.id, selectedNode?.type, nodeDraft, nodeTypes, loadAgentWorkflows, selectedAgentId]);

  const handleNodeDataChange = (field: string, value: any) => {
    setNodeDraft((draft: any) => {
      if (!draft) return draft;
      if (field === "fields") {
        return { ...draft, fields: value };
      }
      return { ...draft, [field]: value };
    });
  };

  const handleAddPin = (pinType: "input" | "output" | "out") => {
    if (!selectedNode) return;

    // Show input box for new pin
    setAddingPin({ type: pinType, value: "" });
  };

  const handleSubmitPin = async () => {
    if (!selectedNode || !addingPin || !addingPin.value.trim()) return;

    const pinName = addingPin.value.trim();
    const pinType = addingPin.type;

    // Store original state for potential rollback
    const pinMappingKey =
      pinType === "input"
        ? "input_pins"
        : pinType === "output"
        ? "output_pins"
        : "next_pins";
    const originalPins =
      (selectedNode.data as any).pinMappings?.[pinMappingKey] || [];
    const originalPinMappings = { ...(selectedNode.data as any).pinMappings };

    // Generate a temporary ID for optimistic update
    const tempId = `temp-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    // Optimistically update the UI immediately
    const pinKey =
      pinType === "input"
        ? "inputPins"
        : pinType === "output"
        ? "outputPins"
        : "outPins";

    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === selectedNode.id) {
          const currentPins = (node.data as any)[pinKey] || [];
          const currentPinMappings = (node.data as any).pinMappings || {};
          const currentPinMappingArray =
            currentPinMappings[pinMappingKey] || [];

          const updatedNode = {
            ...node,
            data: {
              ...node.data,
              [pinKey]: [...currentPins, { name: pinName, id: tempId }],
              pinMappings: {
                ...currentPinMappings,
                [pinMappingKey]: [
                  ...currentPinMappingArray,
                  { name: pinName, id: tempId },
                ],
              },
            },
          };

          // Update selectedNode to reflect the changes immediately
          setSelectedNode(updatedNode);

          return updatedNode;
        }
        return node;
      })
    );

    // Clear the adding pin state
    setAddingPin(null);

    try {
      let createdPin;

      // Call the appropriate API based on pin type
      switch (pinType) {
        case "input":
          createdPin = await workflowAPI.createInputPin(
            workflowId,
            selectedNode.id,
            pinName
          );
          break;
        case "output":
          createdPin = await workflowAPI.createOutputPin(
            workflowId,
            selectedNode.id,
            pinName
          );
          break;
        case "out":
          createdPin = await workflowAPI.createNextPin(
            workflowId,
            selectedNode.id,
            pinName
          );
          break;
        default:
          throw new Error(`Unknown pin type: ${pinType}`);
      }

      // Update with the real API response
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === selectedNode.id) {
            const currentPins = (node.data as any)[pinKey] || [];
            const currentPinMappings = (node.data as any).pinMappings || {};
            const currentPinMappingArray =
              currentPinMappings[pinMappingKey] || [];

            // Replace the temporary pin with the real one
            const updatedPins = currentPins.map((pin: any) =>
              pin.id === tempId
                ? { name: createdPin.name, id: createdPin.id }
                : pin
            );
            const updatedPinMappings = {
              ...currentPinMappings,
              [pinMappingKey]: currentPinMappingArray.map((pin: any) =>
                pin.id === tempId
                  ? { name: createdPin.name, id: createdPin.id }
                  : pin
              ),
            };

            const updatedNode = {
              ...node,
              data: {
                ...node.data,
                [pinKey]: updatedPins,
                pinMappings: updatedPinMappings,
              },
            };

            // Update selectedNode to reflect the changes
            setSelectedNode(updatedNode);

            return updatedNode;
          }
          return node;
        })
      );

      // Record the action for undo/redo
      recordAction({
        type: "PIN_CREATE",
        nodeId: selectedNode.id,
        pinType: pinType,
        pin: createdPin,
        oldPinMappings: originalPinMappings,
      });

      toast.success(
        `${
          pinType.charAt(0).toUpperCase() + pinType.slice(1)
        } pin "${pinName}" added successfully`
      );
    } catch (error) {
      console.error("Failed to create pin:", error);

      // Rollback to original state on API failure
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === selectedNode.id) {
            const rollbackNode = {
              ...node,
              data: {
                ...node.data,
                [pinKey]: originalPins, // Restore original pins
                pinMappings: originalPinMappings, // Restore original pin mappings
              },
            };

            // Update selectedNode to reflect the rollback
            setSelectedNode(rollbackNode);

            return rollbackNode;
          }
          return node;
        })
      );

      toast.error("Failed to create pin - changes reverted");
    }
  };

  const handleCancelPin = () => {
    setAddingPin(null);
  };

  const handleStartEditPin = (
    pinType: "input" | "output" | "out",
    index: number
  ) => {
    if (!selectedNode) return;

    console.log("Starting to edit pin:", {
      pinType,
      index,
      selectedNode: selectedNode.id,
    });

    const pinMappingKey =
      pinType === "input"
        ? "input_pins"
        : pinType === "output"
        ? "output_pins"
        : "next_pins";
    const currentPins =
      (selectedNode.data as any).pinMappings?.[pinMappingKey] || [];
    const pin = currentPins[index];
    const pinName = typeof pin === "string" ? pin : pin.name || pin;

    console.log("Pin data:", { pin, pinName, currentPins });

    setEditingPin({ type: pinType, index, value: pinName });
  };

  const handleSaveEditPin = async () => {
    if (!selectedNode || !editingPin) return;

    const pinType = editingPin.type;
    const index = editingPin.index;
    const newName = editingPin.value.trim();

    if (!newName) {
      toast.error("Pin name cannot be empty");
      return;
    }

    const pinMappingKey =
      pinType === "input"
        ? "input_pins"
        : pinType === "output"
        ? "output_pins"
        : "next_pins";
    const currentPins =
      (selectedNode.data as any).pinMappings?.[pinMappingKey] || [];
    const pinToUpdate = currentPins[index];

    if (!pinToUpdate || !pinToUpdate.id) {
      toast.error("Cannot find pin to update");
      return;
    }

    // Store the original pin data for potential rollback
    const originalPin = { ...pinToUpdate };
    const originalPinMappings = { ...(selectedNode.data as any).pinMappings };

    // Optimistically update the UI immediately with user input
    const updatedPins = [...currentPins];
    updatedPins[index] = { name: newName, id: pinToUpdate.id };

    const pinMappings = (selectedNode.data as any).pinMappings;
    const updatedPinMappings = {
      ...pinMappings,
      [pinMappingKey]: pinMappings[pinMappingKey].map((pin: any) =>
        pin.id === pinToUpdate.id ? { name: newName, id: pinToUpdate.id } : pin
      ),
    };

    // Update the UI optimistically
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === selectedNode.id) {
          const updatedNode = {
            ...node,
            data: {
              ...node.data,
              [pinMappingKey]: updatedPins,
              pinMappings: updatedPinMappings,
            },
          };

          // Update selectedNode to reflect the changes immediately
          setSelectedNode(updatedNode);

          return updatedNode;
        }
        return node;
      })
    );

    setEditingPin(null);

    try {
      // Call the update pin API in the background
      await workflowAPI.updatePin(
        workflowId,
        selectedNode.id,
        pinMappingKey,
        pinToUpdate.id,
        newName
      );
      toast.success("Pin updated successfully");
    } catch (error) {
      console.error("Failed to update pin:", error);

      // Rollback to original state on API failure
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === selectedNode.id) {
            const rollbackNode = {
              ...node,
              data: {
                ...node.data,
                [pinMappingKey]: currentPins, // Restore original pins
                pinMappings: originalPinMappings, // Restore original pin mappings
              },
            };

            // Update selectedNode to reflect the rollback
            setSelectedNode(rollbackNode);

            return rollbackNode;
          }
          return node;
        })
      );

      toast.error("Failed to update pin - changes reverted");
    }
  };

  const handleCancelEditPin = () => {
    setEditingPin(null);
  };

  const handleRemovePin = async (
    pinType: "input" | "output" | "out",
    index: number
  ) => {
    if (!selectedNode) return;

    const pinMappingKey =
      pinType === "input"
        ? "input_pins"
        : pinType === "output"
        ? "output_pins"
        : "next_pins";
    const currentPins =
      (selectedNode.data as any).pinMappings?.[pinMappingKey] || [];
    const pinToRemove = currentPins[index];

    if (!pinToRemove || !pinToRemove.id) {
      toast.error("Cannot find pin to remove");
      return;
    }

    // Check if this is a default pin - don't allow removal of default pins
    const nodeTypeId = (selectedNode.type ||
      selectedNode.data.nodeType) as string;
    const isDefault = isDefaultPin(
      nodeTypeId,
      pinMappingKey,
      String(pinToRemove.name)
    );
    if (isDefault) {
      toast.error("Cannot remove default pins");
      return;
    }

    try {
      // Capture pin data and affected connections before deletion for undo/redo
      const affectedConnections = edges.filter(
        (e) =>
          e.sourceHandle === pinToRemove.id || e.targetHandle === pinToRemove.id
      );

      // Record the action for undo/redo
      recordAction({
        type: "PIN_DELETE",
        nodeId: selectedNode.id,
        pinType: pinType,
        pin: pinToRemove,
        oldPinMappings: (selectedNode.data as any).pinMappings,
        connections: affectedConnections,
      });

      // Call the delete pin API
      await workflowAPI.deletePin(
        workflowId,
        selectedNode.id,
        pinMappingKey,
        pinToRemove.id
      );

      // Update the node by removing the pin
      const updatedPins = currentPins.filter(
        (_: any, i: number) => i !== index
      );
      const pinMappings = (selectedNode.data as any).pinMappings;
      const updatedPinMappings = {
        ...pinMappings,
        [pinMappingKey]: pinMappings[pinMappingKey].filter(
          (pin: any) => pin.id !== pinToRemove.id
        ),
      };

      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === selectedNode.id) {
            const updatedNode = {
              ...node,
              data: {
                ...node.data,
                [pinMappingKey]: updatedPins,
                pinMappings: updatedPinMappings,
              },
            };

            // Update selectedNode to reflect the changes immediately
            setSelectedNode(updatedNode);

            return updatedNode;
          }
          return node;
        })
      );

      // Clean up history for the deleted pin and its connections
      const deletions = [
        { type: "pin" as const, id: pinToRemove.id },
        ...affectedConnections.map((connection) => ({
          type: "connection" as const,
          id: connection.id,
        })),
      ];
      cleanupHistoryForDeletedItems(deletions);

      toast.success("Pin removed successfully");
    } catch (error) {
      console.error("Failed to remove pin:", error);
      toast.error("Failed to remove pin");
    }
  };

  const handleUpdateNode = async () => {
    if (!selectedNode) return;

    try {
      // Prepare the node data for the API
      const nodeLabel = (nodeDraft?.label as any) ?? (selectedNode.data.label || "");
      
      // For webhook nodes, use configuration from nodeDraft or existing configuration
      let nodeConfiguration: any = {};
      if (selectedNode.type === "Webhook") {
        // Webhook node: use configuration from nodeDraft
        nodeConfiguration = {
          ...(selectedNode.data as any).configuration,
          ...(nodeDraft?.configuration as any),
        };
      } else {
        // Other nodes: use fields
        nodeConfiguration = {
          label: nodeLabel,
          ...(nodeDraft?.fields || (selectedNode.data as any).fields || {}),
        };
      }

      const apiNodeData = {
        id: selectedNode.id,
        workflow_id: workflowId,
        label: nodeLabel,
        nodeData: {
          x: selectedNode.position.x,
          y: selectedNode.position.y,
        },
        nodeType: selectedNode.type || selectedNode.data.nodeType,
        pins: {
          input_pins: (selectedNode.data as any).pinMappings?.input_pins || [],
          output_pins:
            (selectedNode.data as any).pinMappings?.output_pins || [],
          next_pins: (selectedNode.data as any).pinMappings?.next_pins || [],
          trigger_pins:
            (selectedNode.data as any).pinMappings?.trigger_pins || [],
        },
        type: "node",
        configuration: nodeConfiguration,
      };

      await workflowAPI.updateNode(workflowId, {
        ...apiNodeData,
        label: String(nodeLabel),
        nodeType: String(selectedNode.type || selectedNode.data.nodeType || ""),
      });

      // Apply the draft to the actual node data only after API success
      // Preserve pinMappings to avoid losing newly added pins
      if (nodeDraft) {
        setNodes((nds) =>
          nds.map((node) =>
            node.id === selectedNode.id
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    ...nodeDraft,
                    // Preserve pinMappings to avoid losing newly added pins
                    pinMappings: node.data.pinMappings,
                  },
                }
              : node
          )
        );
      }

      // For webhook nodes, refresh the webhook URL after save
      if (selectedNode.type === "Webhook") {
        // The WebhookNodeProperties component will automatically refresh
        // when the node data changes, but we can also trigger it manually
        setTimeout(() => {
          // Small delay to ensure backend has processed the update
          toast.success("Webhook node updated successfully");
        }, 500);
      } else {
        toast.success("Node updated successfully");
      }
    } catch (error) {
      console.error("Failed to update node:", error);
      toast.error("Failed to update node");
    }
  };

  const closePropertiesPanel = () => {
    setIsPropertiesPanelOpen(false);
    // Don't clear selectedNode - allow reopening dialog for same node
    setAddingPin(null);
    setEditingPin(null);
  };

  const handleDeleteNode = async (nodeId: string) => {
    try {
      // Capture node data and its connections before deletion for undo/redo
      const nodeToDelete = nodes.find((n) => n.id === nodeId);
      const connectedEdges = edges.filter(
        (e) => e.source === nodeId || e.target === nodeId
      );

      // Record the action for undo/redo
      recordAction({
        type: "NODE_DELETE",
        nodeId,
        node: nodeToDelete,
        connections: connectedEdges,
      });

      // Snapshot node delete with connections
      try {
        snapshotNodeDeleted(workflowId, nodeToDelete, connectedEdges);
      } catch {}

      // Use workflow service to delete node with workflowId
      await workflowAPI.deleteNode(workflowId, nodeId);

      // Remove the node from local state
      setNodes((nds) => nds.filter((node) => node.id !== nodeId));

      // Remove any edges connected to this node
      setEdges((eds) =>
        eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId)
      );

      // Clean up history for the deleted node only (not connections)
      // Connections will be restored when the node is recreated via undo
      cleanupHistoryForDeletedItem("node", nodeId);

      // Close the properties panel
      closePropertiesPanel();

      toast.success("Node deleted successfully");
    } catch (error) {
      console.error("Failed to delete node:", error);
      toast.error("Failed to delete node");
    }
  };

  const confirmDeleteNode = (nodeId: string) => {
    setNodeToDelete(nodeId);
    setIsNodeDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (nodeToDelete) {
      await handleDeleteNode(nodeToDelete);
      setIsNodeDeleteDialogOpen(false);
      setNodeToDelete(null);
    }
  };

  const onEdgeClick = useCallback((event: React.MouseEvent, edge: any) => {
    event.stopPropagation();
    setSelectedEdgeId(edge.id);
    // Don't show dialog - just select the edge for deletion
  }, []);

  const onEdgeHover = useCallback(
    (edgeId: string, position: { x: number; y: number }) => {
      // Handle edge hover for connection details
      const edge = edges.find((e) => e.id === edgeId);
      if (edge) {
        // Edge hover handling
      }
    },
    [edges]
  );

  const onEdgeLeave = useCallback(() => {
    // Edge leave handling
  }, []);

  const lastActivatedNoteRef = useRef<string | null>(null);

  // Handle node click during debug mode
  const onNodeClick = useCallback(
    (event: React.MouseEvent, node: any) => {
      if (node.type === "note") {
        event.stopPropagation();

        // ✅ prevent redundant re-activation
        if (lastActivatedNoteRef.current === node.id) {
          return;
        }

        lastActivatedNoteRef.current = node.id;
        setActiveNoteId(node.id);

        return;
      }

      // ---- non-note logic ----
      lastActivatedNoteRef.current = null;
      setSelectedEdgeId(null);

      if (isDebugMode) {
        if (debugState.visitedNodeIds.has(node.id)) {
          setDebugPanelNodeId(node.id);
          if (!debugPopupDragged) {
            setDebugPopupNodeId(node.id);
          }
        } else {
          setDebugPanelNodeId(node.id);
          if (!debugPopupDragged) {
            setDebugPopupNodeId(node.id);
          }
        }
      }
    },
    [isDebugMode, debugState.visitedNodeIds, debugPopupDragged, setActiveNoteId]
  );

  // Handle canvas click to return to active node
  const onCanvasClick = useCallback(
    (event?: React.MouseEvent) => {
      if (isPasteMode && clipboard && isClipboardValid() && event) {
        // Convert screen coordinates to flow coordinates
        const rect = reactFlowWrapper.current?.getBoundingClientRect();
        if (rect) {
          const flowPosition = screenToFlowPosition({
            x: event.clientX - rect.left,
            y: event.clientY - rect.top,
          });
          handlePaste(flowPosition);
          setIsPasteMode(false);
          return;
        }
      }

      // Clear active note and reset double-click timer when clicking on canvas
      setActiveNoteId(null);
      if (noteClickTimerRef.current) {
        clearTimeout(noteClickTimerRef.current);
        noteClickTimerRef.current = null;
      }
      lastClickedNoteIdRef.current = null;

      if (isDebugMode && debugState.activeNodeId) {
        setDebugPanelNodeId(debugState.activeNodeId);
        if (!debugPopupDragged) {
          setDebugPopupNodeId(debugState.activeNodeId);
        }
      }
      // Clear selected edge but keep edge details dialog open when clicking on canvas
      setSelectedEdgeId(null);
      // Don't close edge details dialog on canvas click
    },
    [
      isPasteMode,
      clipboard,
      isClipboardValid,
      screenToFlowPosition,
      handlePaste,
      isDebugMode,
      debugState.activeNodeId,
      debugPopupDragged,
    ]
  );

  // Handle canvas click for debug popup (no event parameter)
  const onDebugCanvasClick = useCallback(() => {
    if (isDebugMode && debugState.activeNodeId) {
      setDebugPanelNodeId(debugState.activeNodeId);
      if (!debugPopupDragged) {
        setDebugPopupNodeId(debugState.activeNodeId);
      }
    }
  }, [isDebugMode, debugState.activeNodeId, debugPopupDragged]);

  // Handle debug popup drag
  const handleDebugPopupDrag = useCallback(
    (newPosition: { x: number; y: number }) => {
      setDebugPopupPosition(newPosition);
      setDebugPopupDragged(true);
    },
    []
  );

  // Handle node double click to open properties dialog
  const onNodeDoubleClick = useCallback(
    (event: React.MouseEvent, node: any) => {
      if (node.type === "note") {
        setActiveNoteId(node?.id);
        return;
      }
      console.log(node, "Double Click");
      // existing behavior for other nodes
      if (isDebugMode) return;

      if (selectedNode && selectedNode.id === node.id) {
        setIsPropertiesPanelOpen(true);
      }
    },
    [setActiveNoteId, selectedNode, isDebugMode]
  );

  // Create dynamic node palette from API data
  const nodePalette = useMemo(() => {
    return nodeTypes.map((nodeType) => ({
      type: nodeType.id,
      label: nodeType.name,
      description: nodeType.description,
      icon: getNodeIcon(nodeType.id),
      color: getNodeColor(nodeType.id),
      category: getNodeCategory(nodeType.module),
      nodeTypeData: nodeType, // Store the full API data
    }));
  }, [nodeTypes]);

  const filteredNodes = useMemo(() => {
    if (!searchTerm) return nodePalette;

    return nodePalette.filter(
      (node) =>
        node.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        node.description.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm, nodePalette]);

  // Bulk delete function for multiple selected nodes
  const handleBulkDeleteNodes = useCallback(
    async (nodeIds: string[]) => {
      if (nodeIds.length === 0) return;

      // Show loading state
      const loadingToastId = toast.loading(
        `Deleting ${nodeIds.length} node(s)...`
      );

      try {
        // Capture all node data and connections before deletion for undo/redo
        const nodesToDelete = nodeIds.map((nodeId) => {
          const node = nodes.find((n) => n.id === nodeId);
          const connectedEdges = edges.filter(
            (e) => e.source === nodeId || e.target === nodeId
          );
          return { nodeId, node, connectedEdges };
        });

        // Record a single bulk delete action for undo/redo
        recordAction({
          type: "BULK_NODE_DELETE",
          nodeIds,
          nodes: nodesToDelete.map((n) => n.node),
          connections: nodesToDelete.flatMap((n) => n.connectedEdges),
        });

        // Delete each node sequentially to avoid race conditions
        for (const nodeId of nodeIds) {
          try {
            const nodeToDelete = nodes.find((n) => n.id === nodeId);
            const connectedEdges = edges.filter(
              (e) => e.source === nodeId || e.target === nodeId
            );

            // Snapshot node delete with connections
            try {
              snapshotNodeDeleted(workflowId, nodeToDelete, connectedEdges);
            } catch {}

            // Use workflow service to delete node with workflowId
            await workflowAPI.deleteNode(workflowId, nodeId);

            // Clean up history for the deleted node
            cleanupHistoryForDeletedItem("node", nodeId);
          } catch (error) {
            console.error(`Failed to delete node ${nodeId}:`, error);
            // Continue with other nodes even if one fails
          }
        }

        // Remove all deleted nodes from local state
        setNodes((nds) => nds.filter((node) => !nodeIds.includes(node.id)));

        // Remove any edges connected to deleted nodes
        setEdges((eds) =>
          eds.filter(
            (edge) =>
              !nodeIds.includes(edge.source) && !nodeIds.includes(edge.target)
          )
        );

        // Clear selection
        setSelectedNodes([]);
        setSelectedEdges([]);
        setSelectedNode(null);

        // Close the properties panel
        closePropertiesPanel();

        // Dismiss the loading toast and show success message
        toast.dismiss(loadingToastId);
        toast.success(`Successfully deleted ${nodeIds.length} node(s)`);
      } catch (error) {
        console.error("Failed to delete nodes:", error);
        // Dismiss the loading toast and show error message
        toast.dismiss(loadingToastId);
        toast.error("Failed to delete some nodes");
      }
    },
    [
      nodes,
      edges,
      recordAction,
      workflowAPI,
      workflowId,
      cleanupHistoryForDeletedItem,
      setNodes,
      setEdges,
      setSelectedNodes,
      setSelectedEdges,
      setSelectedNode,
      closePropertiesPanel,
    ]
  );

  // Context menu handler for bulk operations
  const onCanvasContextMenu = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();

      // Only show context menu if there are selected nodes
      if (selectedNodes.length > 0) {
        // Create context menu
        const contextMenu = document.createElement("div");
        contextMenu.className =
          "fixed bg-slate-800 border border-slate-600 rounded-lg shadow-lg py-1 min-w-48";
        contextMenu.style.left = `${event.clientX}px`;
        contextMenu.style.top = `${event.clientY}px`;

        // Add delete option
        const deleteOption = document.createElement("button");
        deleteOption.className =
          "w-full px-3 py-2 text-left text-sm hover:bg-slate-700 flex items-center space-x-2 text-red-400 hover:text-red-300";
        deleteOption.innerHTML = `
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
                <span>Delete ${selectedNodes.length} node(s)</span>
            `;
        deleteOption.onclick = () => {
          const nodeIds = selectedNodes.map((node) => node.id);
          handleBulkDeleteNodes(nodeIds);
          document.body.removeChild(contextMenu);
        };

        contextMenu.appendChild(deleteOption);
        document.body.appendChild(contextMenu);

        // Remove context menu when clicking elsewhere
        const removeMenu = () => {
          if (document.body.contains(contextMenu)) {
            document.body.removeChild(contextMenu);
          }
          document.removeEventListener("click", removeMenu);
        };

        setTimeout(() => {
          document.addEventListener("click", removeMenu);
        }, 100);
      }
    },
    [selectedNodes, handleBulkDeleteNodes]
  );

  // Separate useEffect for delete key handling (after handleBulkDeleteNodes is defined)
  useEffect(() => {
    const handleDeleteKey = (e: KeyboardEvent) => {
      // Only handle shortcuts when not typing in input fields
      const target = e.target as HTMLElement;
      const isInputField =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.contentEditable === "true" ||
        target.closest('[contenteditable="true"]');

      if (isInputField) {
        return; // Don't prevent default for input fields
      }

      if (e.key === "Delete") {
        if (selectedNodes.length > 0) {
          // Delete selected nodes when Delete key is pressed (priority over connections)
          e.preventDefault();
          const nodeIds = selectedNodes.map((node) => node.id);
          handleBulkDeleteNodes(nodeIds);
        } else if (selectedEdgeId) {
          // Delete selected connection when Delete key is pressed (only if no nodes selected)
          e.preventDefault();
          handleDeleteEdge(selectedEdgeId);
          setSelectedEdgeId(null);
        }
      }
    };

    document.addEventListener("keydown", handleDeleteKey);
    return () => document.removeEventListener("keydown", handleDeleteKey);
  }, [selectedNodes, selectedEdgeId, handleBulkDeleteNodes, handleDeleteEdge]);

  // Chat functionality
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom function
  const scrollToBottom = useCallback(() => {
    if (messagesContainerRef.current) {
      setTimeout(() => {
        const el = messagesContainerRef.current;
        if (el) {
          el.scrollTo({
            top: el.scrollHeight,
            behavior: "smooth",
          });
          setTimeout(() => {
            el.scrollTop = el.scrollHeight;
          }, 100);
        }
      }, 150);
    }
  }, []);

  // Fetch conversations list - EXACT same as Chat Screen
  const fetchConversations = useCallback(async (): Promise<
    ConversationListItem[]
  > => {
    try {
      setLoadingConversations(true);
      const response = await get<any[]>(`/conversations/${agentId}`);

      // Handle null or undefined response data
      if (!response.data || !Array.isArray(response.data)) {
        console.warn(
          "Conversations response is null, undefined, or not an array"
        );
        return [];
      }

      const data = response.data;

      // Transform API data to match UI structure - EXACT same as Chat Screen
      const transformedConversations: ConversationListItem[] = data.map(
        (conv: any) => ({
          id: conv.conversation_id || conv.id,
          title:
            conv.summary ||
            conv.title ||
            `Conversation ${(conv.conversation_id || conv.id || "").slice(-8)}`,
          lastMessage: "Click to view messages",
          timestamp: conv.created_at
            ? new Date(conv.created_at * 1000).toISOString()
            : new Date().toISOString(),
          unread: 0,
        })
      );

      return transformedConversations;
    } catch (error) {
      console.error("Error fetching conversations:", error);
      toast.error("Failed to load conversations");
      return [];
    } finally {
      setLoadingConversations(false);
    }
  }, [get, agentId]);

  // Fetch messages for a conversation - EXACT same as Chat Screen
  const fetchMessages = useCallback(
    async (conversationId: string) => {
      try {
        setLoadingMessages(true);
        const response = await get<ApiConversationWithMessages>(
          `/conversation/${conversationId}`
        );

        // Handle null or undefined response data
        if (!response.data) {
          console.warn("Conversation details response is null or undefined");
          setMessages([]);
          return;
        }

        const data = response.data;

        // Map API messages to ApiMessage interface - EXACT same as Chat Screen
        const mappedMessages: ApiMessage[] = (data.messages || []).map(
          (msg: any) => ({
            id: msg.id,
            content: msg.content || "",
            role: msg.role,
            conversation_id: msg.conversation_id,
            created_at: msg._ts,
            response_id: msg.response_id,
            type: msg.type || "message",
            metadata: msg.metadata || [],
            timestamp: msg._ts, // Add timestamp field for display
            files: msg.files || [], // Preserve files array from API response
          })
        );

        setMessages(mappedMessages);

        if (data.response_id) {
          setLastResponseId(data.response_id);
        } else if (data.messages && data.messages.length > 0) {
          const lastMessage = data.messages[data.messages.length - 1];
          if (lastMessage.response_id) {
            setLastResponseId(lastMessage.response_id);
          }
        }
      } catch (error) {
        console.error("Error fetching messages:", error);
        toast.error("Failed to load messages");
        setMessages([]);
      } finally {
        setLoadingMessages(false);
      }
    },
    [get]
  );

  // First time conversation loading with auto-selection
  const fetchConversationsAndSelectLatest = useCallback(async () => {
    try {
      const conversations = await fetchConversations();
      setConversations(conversations);
      setHasLoadedConversations(true);
      setConversationsLoadedAt(Date.now());

      if (conversations.length > 0) {
        // Auto-select latest conversation (first in list)
        const latestConversation = conversations[0];
        setSelectedConversation(latestConversation);
        await fetchMessages(latestConversation.id);
      }
    } catch (error) {
      console.error("Error loading conversations:", error);
    }
  }, [fetchConversations, fetchMessages]);

  // Handle sidebar open with smart loading
  const handleSidebarOpen = useCallback(async () => {
    if (!hasLoadedConversations) {
      // First time: Load conversations + select latest + load messages
      await fetchConversationsAndSelectLatest();
    } else {
      // Re-open: Only load messages for selected conversation
      if (selectedConversation) {
        await fetchMessages(selectedConversation.id);
      }
    }
  }, [
    hasLoadedConversations,
    selectedConversation,
    fetchConversationsAndSelectLatest,
    fetchMessages,
  ]);

  // 🎤 Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isAudioSupported, setIsAudioSupported] = useState(false);

  const [pendingAudioBlob, setPendingAudioBlob] = useState<Blob | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0); // seconds

  const recognitionRef = useRef<any | null>(null);
  const recordingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SR) {
      setIsAudioSupported(false);
      return;
    }

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US"; // change if needed

    recognitionRef.current = recognition;
    setIsAudioSupported(true);
  }, []);

  const handleStartRecording = () => {
    if (!selectedConversation) {
      toast.error("Please select a conversation first");
      return;
    }

    const recognition = recognitionRef.current;
    if (!recognition) {
      toast.error("Voice recording not supported in this browser");
      return;
    }

    // clear previous text and timer
    setNewMessage("");
    setRecordingDuration(0);

    // timer for UI
    const startTime = Date.now();
    recordingTimerRef.current = window.setInterval(() => {
      setRecordingDuration(Math.floor((Date.now() - startTime) / 1000));
    }, 500);

    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      // put recognized text into input field
      setNewMessage(transcript);
    };

    recognition.onend = () => {
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    };

    recognition.onerror = (e: any) => {
      console.error("Speech recognition error", e);
      toast.error("Voice recognition error");
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    };

    recognition.start();
    setIsRecording(true);
  };

  const handleStopRecording = () => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.stop();
    }
    // onend handler will clean up timer & state
  };

  const handleCancelRecording = () => {
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onresult = null; // ignore results
      recognition.stop();
    }

    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }

    setIsRecording(false);
    setRecordingDuration(0);
    setNewMessage(""); // clear dictated text
  };

  const handleToggleRecording = () => {
    if (!isAudioSupported || isThinking || loadingMessages) return;

    if (isRecording) {
      handleStopRecording();
    } else {
      handleStartRecording();
    }
  };

  // Create new conversation - EXACT same as Chat Screen
  const handleCreateNewChat = useCallback(async () => {
    try {
      await post(`/conversation/${agentId}`, {});
      const updatedConversations = await fetchConversations();
      setConversations(updatedConversations);

      // Auto-select the new conversation (should be first in list)
      if (updatedConversations.length > 0) {
        const newConversation = updatedConversations[0];
        setSelectedConversation(newConversation);
        setMessages([]); // Clear messages for new conversation
        setLastResponseId(null);
      }

      toast.success("New conversation created");
    } catch (error) {
      console.error("Error creating conversation:", error);
      toast.error("Failed to create conversation");
    }
  }, [post, agentId, fetchConversations]);

  // Send message - EXACT same as Chat Screen
  const handleSendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    const userMessageContent = newMessage.trim();
    setNewMessage("");
    handleStopRecording();
    const userMessage: ApiMessage = {
      id: `temp_${Date.now()}`,
      content: userMessageContent,
      role: "user",
      conversation_id: selectedConversation.id,
      created_at: Date.now() / 1000,
      type: "message",
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsThinking(true);

    // Scroll to bottom after adding user message
    setTimeout(() => scrollToBottom(), 300);

    try {
      const messageData: SendMessageRequest = {
        conversation_id: selectedConversation.id,
        body: {
          previous_response_id: lastResponseId,
          input: [{ role: "user", content: userMessageContent }],
        },
      };

      const response = await post<ChatResponse>(
        `/agent/${agentId}/chat`,
        messageData
      );
      const responseData = response.data;

      if (responseData.response_id) {
        setLastResponseId(responseData.response_id);
      }

      if (responseData.responses && responseData.responses.length > 0) {
        setMessages((prev) => {
          return [...prev, ...responseData.responses];
        });
        // Scroll to bottom after adding AI response
        setTimeout(() => scrollToBottom(), 300);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => prev.filter((msg) => msg.id !== userMessage.id));
      setNewMessage(userMessageContent);
      toast.error("Failed to send message");
    } finally {
      setIsThinking(false);
    }
  }, [
    newMessage,
    selectedConversation,
    lastResponseId,
    post,
    agentId,
    scrollToBottom,
  ]);

  // Handle sidebar toggle
  const toggleSidebar = useCallback(async () => {
    if (!isRightSidebarOpen) {
      // Opening sidebar - ensure fresh state
      if (!hasLoadedConversations) {
        await handleSidebarOpen();
      }
    }
    setIsRightSidebarOpen(!isRightSidebarOpen);
  }, [isRightSidebarOpen, handleSidebarOpen, hasLoadedConversations]);

  // Handle sidebar close
  const handleSidebarClose = useCallback(() => {
    setIsRightSidebarOpen(false);
    // Don't clear selectedConversation - keep it for next open
  }, []);

  // Reset chat state to fresh
  const resetChatState = useCallback(() => {
    setConversations([]);
    setSelectedConversation(null);
    setMessages([]);
    setNewMessage("");
    setIsThinking(false);
    setLastResponseId(null);
    setLoadingConversations(false);
    setLoadingMessages(false);
    setHasLoadedConversations(false);
    setConversationsLoadedAt(null);
    setChatWidth(480); // Reset to default width
  }, []);

  // Chat window resize functionality
  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsResizing(true);

      const startX = e.clientX;
      const startWidth = chatWidth;

      const handleMouseMove = (e: MouseEvent) => {
        const deltaX = startX - e.clientX; // Negative because we're resizing from the left
        const newWidth = startWidth + deltaX;

        // Get available width (viewport width minus left sidebar)
        const availableWidth = window.innerWidth - (paletteCollapsed ? 0 : 320);
        const maxWidth = Math.floor(availableWidth * 0.5); // 50% of available width
        const minWidth = 320; // Same as node palette width

        const constrainedWidth = Math.max(
          minWidth,
          Math.min(maxWidth, newWidth)
        );
        setChatWidth(constrainedWidth);
      };

      const handleMouseUp = () => {
        setIsResizing(false);
        document.removeEventListener("mousemove", handleMouseMove);
        document.removeEventListener("mouseup", handleMouseUp);
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [chatWidth, paletteCollapsed]
  );

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messagesContainerRef.current) {
      const timeoutId = setTimeout(() => {
        const el = messagesContainerRef.current;
        if (el) {
          el.scrollTo({
            top: el.scrollHeight,
            behavior: "smooth",
          });
          setTimeout(() => {
            el.scrollTop = el.scrollHeight;
          }, 100);
        }
      }, 100);
      return () => clearTimeout(timeoutId);
    }
  }, [messages, loadingMessages, selectedConversation, isThinking]);

  // Apply global cursor style when resizing
  useEffect(() => {
    if (isResizing) {
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    } else {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }

    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing]);

  // Reset chat state when workflow changes
  useEffect(() => {
    resetChatState();
  }, [workflowId, resetChatState]);

  // Reset chat state on component unmount (page refresh/navigation)
  useEffect(() => {
    return () => {
      resetChatState();
    };
  }, [resetChatState]);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const isLight = theme === "light";

  const colors = {
    canvasBg: isLight ? "#f8fafc" : "#0f172a",
    panelBg: isLight ? "#fdfdfd" : "bg-slate-800/90",
    panelBorderClass: isLight
      ? "border border-gray-300"
      : "border border-slate-600",
    panelText: isLight ? "text-gray-700" : "text-gray-200",
    controlsClass: isLight
      ? "bg-white/90 border border-gray-300 shadow-lg"
      : "bg-slate-800 border border-slate-600 shadow-lg",
    minimapClass: isLight
      ? "!bg-white/90 !border !border-gray-300 !shadow-lg"
      : "!bg-slate-800/90 !border !border-slate-600 !shadow-lg",
    minimapNode: isLight ? "#0369a1" : "#3b82f6",
    backgroundGrid: isLight ? "#000000" : "#e2e8f0",
    lassoFill: isLight ? "rgba(59,130,246,0.06)" : "rgba(59,130,246,0.10)",
    lassoStroke: isLight ? "rgba(59,130,246,0.85)" : "rgba(59,130,246,0.8)",
    areaBorder: isLight
      ? "border-2 border-blue-600 bg-blue-600/6"
      : "border-2 border-blue-500 bg-blue-500/10",
    edgeGradientStart: isLight ? "#8b5cf6" : "#ae53ba",
    edgeGradientEnd: isLight ? "#2563eb" : "#2a8af6",
    debugStops: isLight
      ? ["#7c3aed", "#2563eb", "#0891b2", "#059669", "#d97706"]
      : ["#8b5cf6", "#3b82f6", "#06b6d4", "#10b981", "#f59e0b"],
    markerStroke: isLight ? "#2563eb" : "#2a8af6",
    nodeBg: isLight ? "#ffffff" : "#0b1220",
    nodeText: isLight ? "#0f172a" : "#e2e8f0",
    nodeShadow: isLight
      ? "0 0 0 3px rgba(59,130,246,0.25)"
      : "0 0 0 3px rgba(59,130,246,0.55)",
    handleBg: isLight ? "#10b981" : "#34d399",
    handleBorder: isLight ? "#065f46" : "#059669",
  };

  return (
    <div
      className={`${
        isFullscreen
          ? "fixed inset-0 z-50 mt-16 h-(calc(100%-64px))"
          : "h-full w-full"
      } flex flex-col bg-slate-900 overflow-hidden`}
    >
      {/* Full-screen Loading Overlay */}
      <FullScreenLoader
        isLight={isLight}
        isVisible={isWorkflowLoading && !isPasteOperation}
        title="Loading Workflow"
        description="Please wait while we load your workflow..."
      />

      {/* Full-screen Export Loading Overlay */}
      <FullScreenLoader
        isLight={isLight}
        isVisible={isExportLoading}
        title="Exporting Workflow"
        description="Generating file for download..."
      />

      {/* Full Menu Bar */}
      <div
        className={`${
          isLight
            ? "bg-white/90  border-b border-gray-300"
            : "bg-slate-800 border-b border-slate-700"
        } px-4 py-3 flex items-center justify-between`}
      >
        {/* Left Section - Workflow Name and Back Button */}
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleBackToWorkflowManager}
            className={
              isLight
                ? "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                : "text-slate-300 hover:text-white hover:bg-slate-700"
            }
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>

          <div
            className={`${
              isLight ? "text-gray-900" : "text-white"
            } font-semibold text-lg`}
          >
            {currentWorkflowName}
          </div>

          <Button
            variant="outline"
            size="sm"
            className={cn(
              isLight
                ? "border-gray-300 hover:bg-gray-100 transition-colors"
                : "border-slate-600 hover:bg-slate-700 transition-colors",
              paletteMode === "workflows"
                ? "bg-purple-600 text-white border-purple-500 hover:bg-purple-700"
                : isLight
                ? "text-gray-700 hover:text-gray-900"
                : "text-slate-300 hover:text-white"
            )}
            onClick={togglePaletteMode}
            title="Toggle workflow list"
          >
            <List className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            className={cn(
              isLight
                ? "border-gray-300 hover:bg-gray-100 transition-colors"
                : "border-slate-600 hover:bg-slate-700 transition-colors",
              paletteLayout === "compact"
                ? "bg-blue-600 text-white border-blue-500 hover:bg-blue-700"
                : isLight
                ? "text-gray-700 hover:text-gray-900"
                : "text-slate-300 hover:text-white"
            )}
            onClick={togglePaletteLayout}
            title="Toggle compact node list"
          >
            <Grid3X3 className="w-4 h-4" />
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={togglePaletteCollapse}
            title={paletteCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={
              isLight
                ? "text-gray-700 border-gray-300 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                : "text-slate-300 border-slate-600 hover:bg-slate-700 hover:text-white transition-colors"
            }
          >
            {paletteCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </Button>

          {/* Export and Edit Workflow Details Buttons */}
          <div className="flex items-center space-x-2 pl-5">
            {/* Export Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportWorkflow}
              disabled={isExporting}
              className={
                isLight
                  ? "text-gray-700 border-gray-300 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                  : "text-slate-300 border-slate-600 hover:bg-slate-700 hover:text-white transition-colors"
              }
              title={isExporting ? "Generating file..." : "Export workflow"}
            >
              {isExporting ? (
                <div className="relative w-4 h-4">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-3 h-3 bg-slate-300 rounded-sm animate-pulse"></div>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div
                      className="w-2 h-2 bg-slate-400 rounded-sm animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    ></div>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div
                      className="w-1 h-1 bg-slate-500 rounded-full animate-ping"
                      style={{ animationDelay: "0.4s" }}
                    ></div>
                  </div>
                </div>
              ) : (
                <Download className="w-4 h-4" />
              )}
            </Button>

            {/* Edit Details Button */}
            <Dialog open={isEditDialogOpen} onOpenChange={handleEditDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={
                    isLight
                      ? "text-gray-700 border-gray-300 hover:bg-gray-100 hover:text-gray-900 transition-colors"
                      : "text-slate-300 border-slate-600 hover:bg-slate-700 hover:text-white transition-colors"
                  }
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Details
                </Button>
              </DialogTrigger>
              <DialogContent className="w-2xl max-w-3xl">
                <DialogHeader>
                  <DialogTitle>Edit Workflow Details</DialogTitle>
                  <DialogDescription>
                    Update your workflow's name and description
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(handleEditWorkflow)}
                    className="space-y-4"
                  >
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Workflow Name</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter workflow name"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Describe what this workflow does"
                              className={"scrollbar-modern"}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end space-x-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          form.reset();
                          setIsEditDialogOpen(false);
                        }}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" disabled={isEditing}>
                        {isEditing ? "Updating..." : "Update Workflow"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Middle Section - Workflow Controls */}
        <div className="flex items-center space-x-2"></div>
        {/* Right Section - Editor Actions */}
        <div className="flex items-center space-x-2">
          {/* Layout Options */}
          <div className="flex items-center space-x-2">
            <Button
              className={cn(
                "h-7 px-2 py-[18px] !hover:bg-gray-100 text-xs flex items-center justify-center",
                isLight
                  ? "text-gray-700 bg-gray-100 hover:bg-none"
                  : "text-slate-300 bg-[#334155] hover:bg-[#334155]"
              )}
              size="sm"
              variant="ghost"
              onClick={handleCreateNotes}
            >
              Create Notes
            </Button>
            {/* Connection Line Thickness Dropdown - Hidden in debug mode */}
            {!isDebugMode && (
              <div
                className={cn(
                  "flex items-center space-x-1 rounded-lg p-1 mr-4",
                  isLight
                    ? "bg-gray-100"
                    : isDarkMode
                    ? "bg-slate-700"
                    : "bg-slate-100"
                )}
              >
                <div className="relative" data-thickness-button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setShowThicknessDropdown(!showThicknessDropdown)
                    }
                    className={cn(
                      "h-7 px-2 text-xs flex items-center justify-center",
                      isConnectionThicknessEnabled
                        ? "bg-blue-600 text-white"
                        : isLight
                        ? "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                        : "text-slate-300 hover:text-white hover:bg-slate-600"
                    )}
                    title="Connection Line Thickness"
                  >
                    <LineChart className="w-3 h-3 mr-1" />
                    Thickness
                  </Button>

                  {showThicknessDropdown && (
                    <div
                      data-thickness-dropdown
                      className={cn(
                        "absolute top-8 left-0 rounded-lg shadow-lg py-2 z-50 min-w-48 transition-all duration-150",
                        isLight
                          ? "bg-white border border-gray-300 text-gray-700"
                          : "bg-slate-800 border border-slate-600 text-slate-200"
                      )}
                    >
                      <div
                        className={cn(
                          "px-3 py-1 text-xs mb-2",
                          isLight
                            ? "text-gray-600 border-b border-gray-300"
                            : "text-slate-400 border-b border-slate-600"
                        )}
                      >
                        Line Thickness
                      </div>
                      {lineThickness?.map((option: any) => {
                        const isActive = !option.key
                          ? !isConnectionThicknessEnabled
                          : isConnectionThicknessEnabled &&
                            connectionThickness === option.key;
                        return (
                          <button
                            key={option.key ?? "minimal"}
                            onClick={() => {
                              setIsConnectionThicknessEnabled(!!option.key);
                              option.key && setConnectionThickness(option.key);
                              setShowThicknessDropdown(false);
                            }}
                            className={cn(
                              "w-full px-3 py-2 text-left text-sm flex items-center space-x-3 rounded-md transition-colors duration-150 focus:ring focus:ring-blue-300/40",
                              isActive
                                ? "bg-blue-600 text-white"
                                : isLight
                                ? "text-gray-700 hover:bg-gray-200 active:bg-gray-300"
                                : "text-slate-300 hover:bg-slate-700 active:bg-slate-600"
                            )}
                          >
                            <div className="flex flex-col space-y-1 items-center">
                              <div
                                className={`w-16 rounded-full bg-slate-400 h-${option.px}`}
                              ></div>
                              <span className="text-xs">{option.label}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Clipboard Controls - Hidden in debug mode */}
            {!isDebugMode && (
              <div
                className={
                  isLight
                    ? "flex items-center space-x-1 bg-white border border-gray-300 rounded-lg p-1"
                    : "flex items-center space-x-1 bg-slate-700 rounded-lg p-1"
                }
              >
                {/* Selection Mode Dropdown */}
                <div className="relative selection-dropdown">
                  <Button
                    size="sm"
                    variant={selectionMode !== "normal" ? "default" : "ghost"}
                    onClick={toggleSelectionOptions}
                    className={cn(
                      "h-7 px-2 text-xs",
                      selectionMode !== "normal"
                        ? "bg-blue-600 text-white"
                        : isLight
                        ? "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                        : "text-slate-300 hover:text-white hover:bg-slate-600"
                    )}
                    title={`Selection Mode: ${
                      selectionMode === "normal"
                        ? "Normal"
                        : selectionMode === "selection"
                        ? "Multi Selection"
                        : "Lasso"
                    }`}
                  >
                    <MousePointer className="w-3 h-3 mr-1" />
                    Select
                  </Button>

                  {showSelectionOptions && (
                    <div
                      className={cn(
                        "absolute top-8 left-0 rounded-lg shadow-lg py-1 z-50 min-w-48",
                        isLight
                          ? "bg-white border border-gray-300"
                          : "bg-slate-800 border border-slate-600"
                      )}
                    >
                      <button
                        onClick={() => setSelectionModeAndClose("normal")}
                        className={`w-full px-3 py-2 text-left text-sm  flex items-center space-x-2 ${
                          selectionMode === "normal"
                            ? "bg-blue-600 text-white"
                            : isLight
                            ? "text-gray-700 hover:bg-gray-300"
                            : "text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        <MousePointer className="w-4 h-4" />
                        <span>Normal Selection</span>
                      </button>
                      <button
                        onClick={() => setSelectionModeAndClose("selection")}
                        className={`w-full px-3 py-2 text-left text-sm  flex items-center space-x-2 ${
                          selectionMode === "selection"
                            ? "bg-blue-600 text-white"
                            : isLight
                            ? "text-gray-700 hover:bg-gray-300"
                            : "text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        <MousePointer className="w-4 h-4" />
                        <span>Multi Selection (Ctrl+Click)</span>
                      </button>
                      <button
                        onClick={() => setSelectionModeAndClose("lasso")}
                        className={`w-full px-3 py-2 text-left text-sm  flex items-center space-x-2 ${
                          selectionMode === "lasso"
                            ? "bg-blue-600 text-white"
                            : isLight
                            ? "text-gray-700 hover:bg-gray-300"
                            : "text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        <MousePointer className="w-4 h-4" />
                        <span>Lasso Selection</span>
                      </button>
                      <button
                        onClick={() => setSelectionModeAndClose("area")}
                        className={`w-full px-3 py-2 text-left text-sm  flex items-center space-x-2 ${
                          selectionMode === "area"
                            ? "bg-blue-600 text-white"
                            : isLight
                            ? "text-gray-700 hover:bg-gray-300"
                            : "text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        <MousePointer className="w-4 h-4" />
                        <span>Area Selection</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="relative">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleCopyButtonClick}
                    disabled={selectedNodes.length === 0}
                    className={cn(
                      "h-7 px-2 text-xs",
                      selectedNodes.length === 0
                        ? "text-slate-500 cursor-not-allowed"
                        : isLight
                        ? "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                        : "text-slate-300 hover:text-white hover:bg-slate-600"
                    )}
                    title="Copy selected nodes"
                  >
                    <ClipboardCopy className="w-3 h-3 mr-1" />
                    Copy
                  </Button>

                  {showCopyDropdown && selectedNodes.length > 0 && (
                    <div
                      data-copy-dropdown
                      className={cn(
                        "absolute top-8 left-0 rounded-md shadow-lg z-50 min-w-48",
                        isLight
                          ? "bg-white border border-gray-300"
                          : "bg-slate-700 border border-slate-600"
                      )}
                    >
                      <button
                        onClick={() => handleCopy(true)}
                        className={`w-full px-3 py-2 text-left text-sm ${
                          isLight
                            ? "text-gray-700 hover:bg-gray-100"
                            : "text-slate-200 hover:bg-slate-600"
                        } rounded-t-md flex items-center`}
                      >
                        <ClipboardCopy className="w-3 h-3 mr-2" />
                        Copy nodes + connections
                      </button>
                      <button
                        onClick={() => handleCopy(false)}
                        className={`w-full px-3 py-2 text-left text-sm ${
                          isLight
                            ? "text-gray-700 hover:bg-gray-100"
                            : "text-slate-200 hover:bg-slate-600"
                        } rounded-b-md flex items-center`}
                      >
                        <ClipboardCopy className="w-3 h-3 mr-2" />
                        Copy nodes only
                      </button>
                    </div>
                  )}
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCut}
                  disabled={selectedNodes.length === 0}
                  className={cn(
                    "h-7 px-2 text-xs",
                    selectedNodes.length === 0
                      ? "text-slate-500 cursor-not-allowed"
                      : isLight
                      ? "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                      : "text-slate-300 hover:text-white hover:bg-slate-600"
                  )}
                  title="Cut selected nodes"
                >
                  <Scissors className="w-3 h-3 mr-1" />
                  Cut
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (isPasteMode) {
                      setIsPasteMode(false);
                    } else {
                      setIsPasteMode(true);
                      const isCrossWorkflow =
                        clipboard &&
                        (clipboard.sourceWorkflowId !== workflowId ||
                          clipboard.sourceAgentId !== agentId);
                      if (isCrossWorkflow) {
                        const sourceInfo =
                          clipboard.sourceAgentId !== agentId
                            ? `Agent ${clipboard.sourceAgentId}, Workflow ${clipboard.sourceWorkflowId}`
                            : `Workflow ${clipboard.sourceWorkflowId}`;
                        toast.info(
                          `Click on canvas to paste nodes from ${sourceInfo}`
                        );
                      } else {
                        toast.info("Click on canvas to paste nodes");
                      }
                    }
                  }}
                  disabled={!clipboard || !isClipboardValid()}
                  className={cn(
                    "h-7 px-2 text-xs",
                    !clipboard || !isClipboardValid()
                      ? "text-slate-500 cursor-not-allowed"
                      : isPasteMode
                      ? "bg-blue-600 text-white"
                      : clipboard &&
                        (clipboard.sourceWorkflowId !== workflowId ||
                          clipboard.sourceAgentId !== agentId)
                      ? "text-orange-300 hover:text-orange-100 hover:bg-orange-600"
                      : isLight
                      ? "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                      : "text-slate-300 hover:text-white hover:bg-slate-600"
                  )}
                  title={
                    isPasteMode
                      ? "Cancel paste"
                      : clipboard &&
                        (clipboard.sourceWorkflowId !== workflowId ||
                          clipboard.sourceAgentId !== agentId)
                      ? `Paste from ${
                          clipboard.sourceAgentId !== agentId
                            ? `Agent ${clipboard.sourceAgentId}, `
                            : ""
                        }Workflow ${clipboard.sourceWorkflowId}`
                      : "Paste nodes"
                  }
                >
                  <ClipboardPaste className="w-3 h-3 mr-1" />
                  {clipboard &&
                  (clipboard.sourceWorkflowId !== workflowId ||
                    clipboard.sourceAgentId !== agentId)
                    ? "Paste (Cross)"
                    : "Paste"}
                </Button>

                {/* Undo/Redo Buttons */}
                <div
                  className={
                    isLight
                      ? "flex items-center border-l border-gray-300 pl-2 ml-2"
                      : "flex items-center border-l border-slate-600 pl-2 ml-2"
                  }
                >
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleUndo}
                    disabled={!canUndo || isUndoRedoProcessing}
                    className={cn(
                      "h-7 px-2 text-xs",
                      !canUndo || isUndoRedoProcessing
                        ? "text-slate-500 cursor-not-allowed"
                        : isLight
                        ? "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                        : "text-slate-300 hover:text-white hover:bg-slate-600"
                    )}
                    title="Undo (Ctrl+Z)"
                  >
                    <Undo2 className="w-3 h-3 mr-1" />
                    Undo
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleRedo}
                    disabled={!canRedo || isUndoRedoProcessing}
                    className={cn(
                      "h-7 px-2 text-xs",
                      !canRedo || isUndoRedoProcessing
                        ? "text-slate-500 cursor-not-allowed"
                        : isLight
                        ? "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                        : "text-slate-300 hover:text-white hover:bg-slate-600"
                    )}
                    title="Redo (Ctrl+Y)"
                  >
                    <Redo2 className="w-3 h-3 mr-1" />
                    Redo
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={toggleKeyboardShortcuts}
                    className={cn(
                      "h-7 px-2 text-xs ml-2",
                      isKeyboardShortcutsEnabled
                        ? "text-green-300 hover:text-green-100 hover:bg-green-600"
                        : isLight
                        ? "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                        : "text-slate-500 hover:text-slate-300 hover:bg-slate-600"
                    )}
                    title={`Keyboard shortcuts ${
                      isKeyboardShortcutsEnabled ? "enabled" : "disabled"
                    }`}
                  >
                    <div className="relative">
                      <Keyboard className="w-3 h-3" />
                      {!isKeyboardShortcutsEnabled && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-4 h-0.5 bg-slate-500 transform rotate-45"></div>
                        </div>
                      )}
                    </div>
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {isDebugMode ? (
            <div className="flex items-center space-x-2">
              <Button
                onClick={startDebug}
                disabled={isDebugLoading}
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {debugState.currentStateId ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" /> Restart
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" /> Start
                  </>
                )}
              </Button>
              <Button
                onClick={isExecutionCompleted ? cancelDebug : nextDebugStep}
                disabled={isDebugLoading || !debugState.currentStateId}
                size="sm"
                className={cn(
                  "text-white",
                  isExecutionCompleted
                    ? "bg-purple-600 hover:bg-purple-700"
                    : "bg-blue-600 hover:bg-blue-700"
                )}
              >
                {isExecutionCompleted ? (
                  "Execution Completed"
                ) : (
                  <>
                    <ArrowRight className="w-4 h-4 mr-2" /> Next Step
                  </>
                )}
              </Button>
              {!isExecutionCompleted && (
                <Button
                  onClick={cancelDebug}
                  disabled={isDebugLoading}
                  size="sm"
                  variant="outline"
                  className="border-red-600 text-red-400 hover:bg-red-600 hover:text-white"
                >
                  <X className="w-4 h-4 mr-2" /> Cancel
                </Button>
              )}
            </div>
          ) : (
            <div
              className={
                isLight
                  ? "flex items-center space-x-1 bg-white/90 rounded-lg p-1"
                  : "flex items-center space-x-1 bg-slate-700 rounded-lg p-1"
              }
            >
              <Button
                onClick={handleTestRun}
                disabled={isDebugLoading}
                size="sm"
                variant="ghost"
                className={cn(
                  "h-7 px-2 text-xs inline-flex items-center justify-center rounded-md transition duration-150 ease-in-out",
                  isDebugLoading
                    ? "bg-purple-500/40 text-purple-200 cursor-not-allowed shadow-none opacity-80"
                    : isLight
                    ? "bg-purple-600 hover:bg-purple-700 hover:text-white text-white"
                    : "bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white"
                )}
                title="Start test run"
              >
                <Play className="w-3 h-3 mr-1" />
                Test Run
              </Button>
              <Button
                onClick={handleRunAll}
                disabled={isDebugLoading || isAutoRunning}
                size="sm"
                variant="ghost"
                className={cn(
                  "h-7 px-2 text-xs inline-flex items-center justify-center rounded-md transition duration-150 ease-in-out",
                  isDebugLoading || isAutoRunning
                    ? "bg-green-500/40 text-green-200 cursor-not-allowed shadow-none opacity-80"
                    : isLight
                    ? "bg-green-600 hover:bg-green-700 hover:text-white text-white"
                    : "bg-green-600 hover:bg-green-700 active:bg-green-800 text-white"
                )}
                title="Run all steps automatically"
              >
                <PlayCircle className="w-3 h-3 mr-1" />
                Run All
              </Button>
              {!isDebugMode && (
                <Button
                  onClick={toggleSidebar}
                  size="sm"
                  variant="ghost"
                  className={cn(
                    "h-7 px-2 text-xs",
                    isRightSidebarOpen
                      ? "bg-blue-600 text-white"
                      : isLight
                      ? "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
                      : "text-slate-300 hover:text-white hover:bg-slate-600"
                  )}
                  title={
                    isRightSidebarOpen
                      ? "Close chat sidebar"
                      : "Open chat sidebar"
                  }
                >
                  <MessageSquare className="w-3 h-3 mr-1" /> Chat
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Node Palette */}
        <div
          className={cn(
            isLight
              ? "bg-white/90 border-r border-gray-300 text-gray-800"
              : "bg-slate-800 border-r border-slate-700 text-slate-200",
            "flex flex-col h-full overflow-hidden transition-all duration-300 ease-in-out",
            paletteCollapsed ? "w-0 opacity-0" : "w-80 opacity-100"
          )}
        >
          {/* Sidebar Content */}
          {!paletteCollapsed && (
            <>
              {/* Search Nodes */}
              <div
                className={cn(
                  "p-4",
                  isLight
                    ? "border-b border-gray-300"
                    : "border-b border-slate-700"
                )}
              >
                <div className="relative">
                  <Search
                    className={cn(
                      "absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4",
                      isLight ? "text-gray-400" : "text-slate-400"
                    )}
                  />
                  <Input
                    placeholder="Search nodes..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={cn(
                      "pl-10 focus:border-blue-500 focus:ring-blue-500",
                      isLight
                        ? "bg-gray-100 border border-gray-300 text-gray-700 placeholder:text-gray-400"
                        : "bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                    )}
                  />
                </div>
              </div>

              {/* Node List or Workflow List */}
              {paletteMode === "nodes" ? (
                <div
                  className={cn(
                    "flex-1 overflow-y-auto scrollbar-modern p-4 flex flex-col",
                    "space-y-3"
                  )}
                >
                  {filteredNodes.map((nodeConfig) => (
                    <div
                      key={nodeConfig.type}
                      draggable
                      onDragStart={() =>
                        onNodeDragStart({} as any, nodeConfig.type)
                      }
                      className={cn(
                        "rounded-lg border transition-all duration-200 group cursor-grab active:cursor-grabbing",
                        paletteLayout === "compact" ? "p-2" : "p-4",
                        isLight
                          ? // light mode node card
                            "border-gray-300 bg-white hover:border-gray-300 hover:bg-gray-50"
                          : // dark mode (original)
                            "border-slate-600 bg-slate-700 hover:border-slate-500 hover:bg-slate-600"
                      )}
                    >
                      <div
                        className={cn(
                          "flex items-start",
                          paletteLayout === "compact"
                            ? "space-x-2"
                            : "space-x-3"
                        )}
                      >
                        <div
                          className={cn(
                            "rounded-lg flex items-center justify-center text-white flex-shrink-0",
                            paletteLayout === "compact"
                              ? "w-6 h-6"
                              : "w-10 h-10"
                          )}
                          style={{ backgroundColor: nodeConfig.color }}
                        >
                          {nodeConfig.icon}
                        </div>

                        {paletteLayout === "expanded" && (
                          <div className="flex-1 min-w-0">
                            <p
                              className={cn(
                                "font-medium text-sm mb-1",
                                isLight ? "text-gray-800" : "text-white"
                              )}
                            >
                              {nodeConfig.label}
                            </p>
                            <p
                              className={cn(
                                "text-xs mb-3",
                                isLight ? "text-gray-600" : "text-slate-300"
                              )}
                            >
                              {nodeConfig.description}
                            </p>

                            {/* Action Buttons / Badges */}
                            <div className="flex flex-wrap gap-1">
                              {nodeConfig.type === "Entry" && (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "text-xs",
                                    isLight
                                      ? "border-green-400 text-green-600"
                                      : "border-green-500 text-green-400"
                                  )}
                                >
                                  Trigger
                                </Badge>
                              )}
                              {["Trigger"].includes(nodeConfig.type) && (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "text-xs",
                                    isLight
                                      ? "border-green-400 text-green-600"
                                      : "border-green-500 text-green-400"
                                  )}
                                >
                                  Trigger
                                </Badge>
                              )}

                              {[
                                "API",
                                "Text",
                                "ToJson",
                                "Parameter",
                                "LLM",
                              ].includes(nodeConfig.type) && (
                                <>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "text-xs",
                                      isLight
                                        ? "border-blue-400 text-blue-600"
                                        : "border-blue-500 text-blue-400"
                                    )}
                                  >
                                    Input
                                  </Badge>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "text-xs",
                                      isLight
                                        ? "border-green-400 text-green-600"
                                        : "border-green-500 text-green-400"
                                    )}
                                  >
                                    Output
                                  </Badge>
                                </>
                              )}

                              {["Switch", "Iterator"].includes(
                                nodeConfig.type
                              ) && (
                                <>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "text-xs",
                                      isLight
                                        ? "border-blue-400 text-blue-600"
                                        : "border-blue-500 text-blue-400"
                                    )}
                                  >
                                    Input
                                  </Badge>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "text-xs",
                                      isLight
                                        ? "border-green-400 text-green-600"
                                        : "border-green-500 text-green-400"
                                    )}
                                  >
                                    Multiple Outputs
                                  </Badge>
                                </>
                              )}

                              {[
                                "KeyValueSet",
                                "KeyValueGet",
                                "GlobalData",
                              ].includes(nodeConfig.type) && (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "text-xs",
                                    isLight
                                      ? "border-orange-400 text-orange-600"
                                      : "border-orange-500 text-orange-400"
                                  )}
                                >
                                  Data
                                </Badge>
                              )}

                              {nodeConfig.type === "Response" && (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "text-xs",
                                    isLight
                                      ? "border-purple-400 text-purple-600"
                                      : "border-purple-500 text-purple-400"
                                  )}
                                >
                                  Response
                                </Badge>
                              )}

                              {["BarChart", "Chart"].includes(
                                nodeConfig.type
                              ) && (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "text-xs",
                                    isLight
                                      ? "border-purple-400 text-purple-600"
                                      : "border-purple-500 text-purple-400"
                                  )}
                                >
                                  Visualization
                                </Badge>
                              )}
                            </div>
                          </div>
                        )}

                        {paletteLayout === "compact" && (
                          <div className="flex-1 min-w-0">
                            <p
                              className={cn(
                                "font-medium text-xs",
                                isLight ? "text-gray-800" : "text-white"
                              )}
                            >
                              {nodeConfig.label}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto scrollbar-modern p-4 flex flex-col space-y-2">
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={
                        isLight
                          ? "text-gray-600 text-sm"
                          : "text-slate-300 text-sm"
                      }
                    >
                      Available Workflows
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowNewWorkflowDialog(true)}
                      className={cn(
                        isLight
                          ? "text-gray-700 border-gray-300 hover:bg-gray-100 hover:text-gray-900"
                          : "text-slate-300 border-slate-600 hover:bg-slate-700 hover:text-white"
                      )}
                      title="Create new workflow"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>

                  {workflowsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <div
                        className={
                          isLight
                            ? "text-gray-500 text-sm"
                            : "text-slate-400 text-sm"
                        }
                      >
                        Loading workflows...
                      </div>
                    </div>
                  ) : workflows.length === 0 ? (
                    <div className="flex items-center justify-center py-8">
                      <div
                        className={
                          isLight
                            ? "text-gray-500 text-sm"
                            : "text-slate-400 text-sm"
                        }
                      >
                        No workflows found
                      </div>
                    </div>
                  ) : (
                    workflows.map((workflow) => (
                      <div
                        key={workflow.id}
                        className={cn(
                          "group p-3 rounded-lg border transition-all duration-200 relative",
                          workflow.id === workflowId
                            ? isLight
                              ? "border-blue-500 bg-blue-50 text-gray-900"
                              : "border-blue-500 bg-blue-900/20 text-white"
                            : isLight
                            ? "border-gray-300 bg-white hover:border-gray-300 hover:bg-gray-50 text-gray-700"
                            : "border-slate-600 bg-slate-700 hover:border-slate-500 hover:bg-slate-600 text-slate-300"
                        )}
                      >
                        <div
                          onClick={() => handleWorkflowSwitch(workflow.id)}
                          className="cursor-pointer"
                        >
                          <div className="font-medium text-sm mb-1">
                            {workflow.name}
                          </div>
                          <div
                            className={cn(
                              "text-xs truncate",
                              isLight ? "text-gray-500" : "text-slate-400"
                            )}
                          >
                            {workflow.description || "No description"}
                          </div>
                        </div>

                        {/* Delete button - only show on hover and not for current workflow */}
                        {workflow.id !== workflowId && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              confirmDeleteWorkflow(workflow.id, workflow.name);
                            }}
                            className={cn(
                              "absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200",
                              isLight
                                ? "text-red-600 hover:text-red-500 hover:bg-red-50"
                                : "text-red-400 hover:text-red-300 hover:bg-red-900/20"
                            )}
                            title={`Delete ${workflow.name}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Main Content Area workflow */}
        <div className="flex-1 h-(calc(100%-64px)) flex flex-col">
          {/* Canvas */}
          <div
            className={`flex-1 relative ${
              isPasteMode
                ? "cursor-crosshair"
                : selectionMode === "lasso"
                ? "cursor-crosshair"
                : selectionMode === "area"
                ? "cursor-crosshair"
                : ""
            }`}
            ref={reactFlowWrapper}
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onDrop={onDrop}
              onDragOver={onDragOver}
              onNodeClick={onNodeClick}
              onEdgeClick={onEdgeClick}
              onNodeDoubleClick={onNodeDoubleClick}
              onMouseDown={
                selectionMode === "lasso"
                  ? handleLassoStart
                  : selectionMode === "area"
                  ? handleAreaStart
                  : undefined
              }
              onMouseMove={
                selectionMode === "lasso"
                  ? handleLassoMove
                  : selectionMode === "area"
                  ? handleAreaMove
                  : undefined
              }
              onMouseUp={
                selectionMode === "lasso"
                  ? handleLassoEnd
                  : selectionMode === "area"
                  ? handleAreaEnd
                  : undefined
              }
              onNodeDragStop={onNodeDragStop}
              onClick={onCanvasClick}
              onContextMenu={onCanvasContextMenu}
              multiSelectionKeyCode={["Control", "Meta"]}
              selectionOnDrag={selectionMode === "lasso"}
              panOnDrag={selectionMode !== "area"}
              nodeTypes={createNodeTypes(
                confirmDeleteNode,
                nodeTypes,
                isDebugMode,
                debugState,
                nextTargetNodes,
                cutNodes,
                isLight,
                handleNoteUpdate,
                handleNoteDelete,
                activeNoteId,
                setActiveNoteId
              )}
              edgeTypes={createEdgeTypes(
                isDebugMode,
                debugState,
                onEdgeHover,
                onEdgeLeave,
                editorMode,
                selectedNode,
                selectedEdgeId,
                isConnectionThicknessEnabled,
                connectionThickness,
                isLight
              )}
              fitView
              style={{
                backgroundColor: colors.canvasBg,
                cursor: selectionMode === "area" ? "crosshair" : "default",
              }}
              connectionMode={ConnectionMode.Strict}
              defaultEdgeOptions={{
                type: "bezier",
                animated: true,
                style: { strokeWidth: 2 },
              }}
              proOptions={{ hideAttribution: true }}
            >
              {/* Canvas Info Panel */}
              <Panel
                position="top-right"
                className={`${colors.panelBg} ${colors.panelBorderClass} rounded-lg shadow-lg p-3`}
              >
                <div className={`text-sm ${colors.panelText}`}>
                  <div>Nodes: {nodes.length}</div>
                  <div>Connections: {edges.length}</div>
                </div>
              </Panel>

              {/* Mode Indicators */}
              {isPasteMode && (
                <Panel
                  position="top-left"
                  className={`text-xs px-3 py-2 rounded-lg shadow-lg ${
                    isLight
                      ? "bg-blue-600 text-white"
                      : "bg-blue-500 text-white"
                  }`}
                >
                  Click on canvas to paste
                </Panel>
              )}
              {selectionMode === "lasso" && (
                <Panel
                  position="top-left"
                  className={`text-xs px-3 py-2 rounded-lg shadow-lg ${
                    isLight
                      ? "bg-green-600 text-white"
                      : "bg-green-500 text-white"
                  }`}
                >
                  Lasso Mode: Draw to select
                </Panel>
              )}

              <Controls className={colors.controlsClass} />
              <MiniMap
                className={colors.minimapClass}
                maskColor={isLight ? "rgba(0,0,0,0.06)" : "rgba(0,0,0,0.3)"}
                nodeColor={colors.minimapNode}
              />
              <Background gap={20} size={1} color={colors.backgroundGrid} />

              {/* Lasso Selection Overlay */}
              {isLassoSelecting && lassoPath && (
                <svg
                  className="absolute inset-0 pointer-events-none z-10"
                  style={{ width: "100%", height: "100%" }}
                >
                  <path
                    d={lassoPath}
                    fill={colors.lassoFill}
                    stroke={colors.lassoStroke}
                    strokeWidth="2"
                    strokeDasharray="5,5"
                  />
                </svg>
              )}

              {/* Area Selection Overlay */}
              {isAreaSelecting && areaSelectionRect && (
                <div
                  className={`absolute pointer-events-none z-10 ${colors.areaBorder}`}
                  style={{
                    left: areaSelectionRect.x,
                    top: areaSelectionRect.y,
                    width: areaSelectionRect.width,
                    height: areaSelectionRect.height,
                  }}
                />
              )}

              {/* SVG Gradients for flowing effects */}
              <svg>
                <defs>
                  <linearGradient id="edge-gradient">
                    <stop offset="0%" stopColor={colors.edgeGradientStart} />
                    <stop offset="100%" stopColor={colors.edgeGradientEnd} />
                  </linearGradient>

                  <linearGradient id="debug-gradient">
                    {colors.debugStops.map((stopColor, idx) => (
                      <stop
                        key={idx}
                        offset={`${
                          (idx / (colors.debugStops.length - 1)) * 100
                        }%`}
                        stopColor={stopColor}
                      />
                    ))}
                  </linearGradient>

                  <marker
                    id="edge-circle"
                    viewBox="-5 -5 10 10"
                    refX="0"
                    refY="0"
                    markerUnits="strokeWidth"
                    markerWidth="10"
                    markerHeight="10"
                    orient="auto"
                  >
                    <circle
                      stroke={colors.markerStroke}
                      strokeOpacity="0.75"
                      r="2"
                      cx="0"
                      cy="0"
                    />
                  </marker>
                </defs>
              </svg>
            </ReactFlow>
          </div>
        </div>

        {/* Right Sidebar - Chat Panel - Hidden in debug mode */}
        {!isDebugMode && (
          <div
            className={cn(
              isLight
                ? "bg-white/90 border-l border-gray-300 text-gray-800"
                : "bg-slate-800 border-l border-slate-700 text-slate-200",
              "flex flex-col h-full overflow-hidden transition-all duration-300 ease-in-out relative",
              isRightSidebarOpen ? "opacity-100" : "w-0 opacity-0",
              isResizing && "select-none"
            )}
            style={{ width: isRightSidebarOpen ? `${chatWidth}px` : "0px" }}
          >
            {isRightSidebarOpen && (
              <>
                {/* Resize Handle */}
                <div
                  className={cn(
                    "absolute left-0 top-0 w-1 h-full cursor-col-resize z-10 transition-colors duration-200",
                    isResizing
                      ? isLight
                        ? "bg-blue-500"
                        : "bg-blue-500"
                      : isLight
                      ? "bg-gray-300 hover:bg-blue-500"
                      : "bg-slate-600 hover:bg-blue-500"
                  )}
                  onMouseDown={handleResizeStart}
                  title="Drag to resize chat window"
                />

                {/* Chat Header */}
                <div
                  className={cn(
                    "flex-shrink-0",
                    isLight
                      ? "border-b border-gray-300"
                      : "border-b border-slate-700"
                  )}
                >
                  {/* Tabs */}
                  <div className="flex border-b border-slate-700">
                    <button
                      onClick={() => setChatMode("agent")}
                      className={cn(
                        "flex-1 px-4 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2",
                        chatMode === "agent"
                          ? isLight
                            ? "bg-white text-blue-600 border-b-2 border-blue-600"
                            : "bg-slate-800 text-blue-400 border-b-2 border-blue-400"
                          : isLight
                          ? "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                          : "text-slate-400 hover:text-white hover:bg-slate-800"
                      )}
                    >
                      <MessageSquare className="w-4 h-4" />
                      Chat with Agent
                    </button>
                    <button
                      onClick={() => setChatMode("workflow-ai")}
                      className={cn(
                        "flex-1 px-4 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2",
                        chatMode === "workflow-ai"
                          ? isLight
                            ? "bg-white text-purple-600 border-b-2 border-purple-600"
                            : "bg-slate-800 text-purple-400 border-b-2 border-purple-400"
                          : isLight
                          ? "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                          : "text-slate-400 hover:text-white hover:bg-slate-800"
                      )}
                    >
                      <Sparkles className="w-4 h-4" />
                      Workflow AI Chat
                    </button>
                  </div>

                  {/* Header Actions */}
                  <div className="p-4 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {chatMode === "agent" ? (
                        <>
                          <MessageSquare
                            className={cn(
                              "w-5 h-5",
                              isLight ? "text-blue-600" : "text-blue-400"
                            )}
                          />
                          <h3
                            className={cn(
                              "font-semibold",
                              isLight ? "text-gray-900" : "text-white"
                            )}
                          >
                            Chat with Agent
                          </h3>
                        </>
                      ) : (
                        <>
                          <Sparkles
                            className={cn(
                              "w-5 h-5",
                              isLight ? "text-purple-600" : "text-purple-400"
                            )}
                          />
                          <h3
                            className={cn(
                              "font-semibold",
                              isLight ? "text-gray-900" : "text-white"
                            )}
                          >
                            Workflow AI Assistant
                          </h3>
                        </>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      {chatMode === "agent" ? (
                        <Button
                          onClick={handleCreateNewChat}
                          size="sm"
                          className={
                            isLight
                              ? "bg-blue-600 hover:bg-blue-700 text-white"
                              : "bg-blue-600 hover:bg-blue-700 text-white"
                          }
                          title="Create new conversation"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          New Chat
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            // Trigger refresh in WorkflowAIChat by re-mounting or using a key
                            // For now, we'll just close and reopen the sidebar
                            setChatMode("agent");
                            setTimeout(() => setChatMode("workflow-ai"), 100);
                          }}
                          className={
                            isLight
                              ? "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                              : "text-slate-400 hover:text-white hover:bg-slate-700"
                          }
                          title="Refresh conversation"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleSidebarClose}
                        className={
                          isLight
                            ? "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                            : "text-slate-400 hover:text-white hover:bg-slate-700"
                        }
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Chat Content */}
                <div className="flex-1 flex flex-col overflow-hidden">
                  {chatMode === "workflow-ai" ? (
                    // Workflow AI Chat
                    agentId && workflowId ? (
                      <WorkflowAIChat
                        workflowId={workflowId}
                        agentId={agentId}
                        onWorkflowUpdate={async (workflow) => {
                          // Reload the current workflow to show updates
                          if (workflowId) {
                            await loadWorkflowById(workflowId);
                          }
                        }}
                        onNodeClick={(nodeId) => {
                          // Find and select the node to open its configuration
                          const node = nodes.find((n) => n.id === nodeId);
                          if (node) {
                            setSelectedNode(node);
                            setIsPropertiesPanelOpen(true);
                            // Fit view to show the node
                            setTimeout(() => {
                              fitView({
                                nodes: [{ id: nodeId }],
                                duration: 300,
                                padding: 0.2,
                              });
                            }, 100);
                          } else {
                            toast.error(`Node ${nodeId} not found in workflow`);
                          }
                        }}
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full text-slate-400 p-4">
                        <p className="text-sm">Workflow ID and Agent ID are required</p>
                      </div>
                    )
                  ) : loadingConversations ? (
                    // First time loading state
                    <div className="flex-1 flex items-center justify-center p-4">
                      <div
                        className={cn(
                          "text-center",
                          isLight ? "text-gray-600" : "text-slate-400"
                        )}
                      >
                        <div
                          className={cn(
                            "animate-spin w-6 h-6 border-2 border-t-transparent rounded-full mx-auto mb-2",
                            isLight ? "border-blue-600" : "border-blue-500"
                          )}
                        ></div>
                        <p
                          className={cn(
                            "text-sm",
                            isLight ? "text-gray-700" : "text-slate-400"
                          )}
                        >
                          Starting fresh...
                        </p>
                      </div>
                    </div>
                  ) : !selectedConversation ? (
                    // No conversations state
                    <div className="flex-1 flex flex-col items-center justify-center p-4 space-y-4">
                      <div
                        className={cn(
                          "text-center",
                          isLight ? "text-gray-600" : "text-slate-400"
                        )}
                      >
                        <MessageSquare
                          className={cn(
                            "w-12 h-12 mx-auto mb-3 opacity-50",
                            isLight ? "text-gray-400" : "text-slate-400"
                          )}
                        />
                        <p
                          className={cn(
                            "text-sm mb-4",
                            isLight ? "text-gray-700" : "text-slate-400"
                          )}
                        >
                          No conversations yet
                        </p>
                        <p
                          className={cn(
                            "text-xs",
                            isLight ? "text-gray-500" : "text-slate-500"
                          )}
                        >
                          Click "New Chat" above to start
                        </p>
                      </div>

                      {/* Disabled input area */}
                      <div className="w-full">
                        <div className="flex space-x-2">
                          <Input
                            placeholder="Type your message..."
                            disabled
                            className={cn(
                              "flex-1 placeholder:text-sm",
                              isLight
                                ? "bg-gray-100 border border-gray-300 text-gray-500 placeholder:text-gray-400"
                                : "bg-slate-700 border-slate-600 text-slate-500 placeholder:text-slate-600"
                            )}
                          />
                          <Button
                            size="sm"
                            disabled
                            className={
                              isLight
                                ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                                : "bg-slate-600 text-slate-500 cursor-not-allowed"
                            }
                          >
                            <MessageSquare className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // Chat interface state
                    <>
                      {/* Messages Area */}
                      <div className="flex-1 overflow-hidden">
                        {loadingMessages ? (
                          <div className="flex items-center justify-center h-full p-4">
                            <div
                              className={cn(
                                "text-center",
                                isLight ? "text-gray-600" : "text-slate-400"
                              )}
                            >
                              <div
                                className={cn(
                                  "animate-spin w-5 h-5 border-2 border-t-transparent rounded-full mx-auto mb-2",
                                  isLight
                                    ? "border-blue-600"
                                    : "border-blue-500"
                                )}
                              ></div>
                              <p
                                className={cn(
                                  "text-sm",
                                  isLight ? "text-gray-700" : "text-slate-400"
                                )}
                              >
                                Loading messages...
                              </p>
                            </div>
                          </div>
                        ) : (
                          <ScrollArea className="h-full">
                            <div
                              ref={messagesContainerRef}
                              className="p-4 space-y-4"
                            >
                              {messages.length === 0 ? (
                                <div
                                  className={cn(
                                    "text-center py-8",
                                    isLight ? "text-gray-600" : "text-slate-400"
                                  )}
                                >
                                  <MessageSquare
                                    className={cn(
                                      "w-8 h-8 mx-auto mb-2 opacity-50",
                                      isLight
                                        ? "text-gray-400"
                                        : "text-slate-400"
                                    )}
                                  />
                                  <p
                                    className={cn(
                                      "text-sm",
                                      isLight
                                        ? "text-gray-700"
                                        : "text-slate-400"
                                    )}
                                  >
                                    Start a conversation
                                  </p>
                                </div>
                              ) : (
                                messages.map((message) => (
                                  <div
                                    key={message.id}
                                    className={cn(
                                      "flex",
                                      message.role === "user"
                                        ? "justify-end"
                                        : "justify-start"
                                    )}
                                  >
                                    <div
                                      className={cn(
                                        "max-w-[80%] rounded-lg p-3 group relative",
                                        message.role === "user"
                                          ? isLight
                                            ? "bg-blue-600 text-white"
                                            : "bg-blue-600 text-white"
                                          : isLight
                                          ? "bg-gray-100 text-gray-800"
                                          : "bg-slate-700 text-slate-100"
                                      )}
                                    >
                                      {/* {message.role === "assistant" &&
                                        selectedConversation && (
                                          <WorkflowLogsButton
                                            conversationId={
                                              selectedConversation.id
                                            }
                                            messageId={message.id}
                                          />
                                        )} */}
                                      <MessageContent  selectedConversation={selectedConversation}  message={message} />
                                    </div>
                                  </div>
                                ))
                              )}

                              {/* Thinking indicator */}
                              {isThinking && (
                                <div className="flex justify-start">
                                  <div
                                    className={cn(
                                      "rounded-lg p-3 max-w-[80%]",
                                      isLight
                                        ? "bg-gray-100 text-gray-800"
                                        : "bg-slate-700 text-slate-100"
                                    )}
                                  >
                                    <div className="flex items-center space-x-2">
                                      <div
                                        className={cn(
                                          "animate-spin w-4 h-4 border-2 border-t-transparent rounded-full",
                                          isLight
                                            ? "border-gray-400"
                                            : "border-slate-400"
                                        )}
                                      ></div>
                                      <span
                                        className={cn(
                                          "text-sm",
                                          isLight
                                            ? "text-gray-700"
                                            : "text-slate-100"
                                        )}
                                      >
                                        Thinking...
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </ScrollArea>
                        )}
                      </div>

                      {/* Input Area */}
                      <div
                        className={cn(
                          "p-4 flex-shrink-0",
                          isLight
                            ? "border-t border-gray-300"
                            : "border-t border-slate-700"
                        )}
                      >
                        <div className="flex flex-col space-y-2">
                          {/* 🔴 Recording bar (shows while recognizing speech) */}
                          {isRecording && (
                            <div
                              className={cn(
                                "flex items-center justify-between px-3 py-2 rounded-lg border",
                                isLight
                                  ? "bg-red-50 border-red-200"
                                  : "bg-red-950/40 border-red-700"
                              )}
                            >
                              <div className="flex items-center space-x-3">
                                {/* Pulsing rays */}
                                <div className="relative flex items-center justify-center w-8 h-8">
                                  <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-30 animate-ping" />
                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                                </div>

                                <div className="flex flex-col">
                                  <span
                                    className={cn(
                                      "text-xs font-medium",
                                      isLight ? "text-red-600" : "text-red-300"
                                    )}
                                  >
                                    Listening…
                                  </span>
                                  <span
                                    className={cn(
                                      "text-xs",
                                      isLight ? "text-red-500" : "text-red-400"
                                    )}
                                  >
                                    {String(
                                      Math.floor(recordingDuration / 60)
                                    ).padStart(2, "0")}
                                    :
                                    {String(recordingDuration % 60).padStart(
                                      2,
                                      "0"
                                    )}
                                  </span>
                                </div>
                              </div>

                              {/* Cancel recording */}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={handleCancelRecording}
                                className={cn(
                                  isLight
                                    ? "text-red-600 hover:bg-red-100"
                                    : "text-red-300 hover:bg-red-900/40"
                                )}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          )}

                          {/* Input + mic + send row */}
                          <div className="flex items-center space-x-2">
                            <Input
                              placeholder="Type your message or use voice..."
                              value={newMessage}
                              onChange={(e) => setNewMessage(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                  e.preventDefault();
                                  handleSendMessage();
                                }
                              }}
                              disabled={isThinking || loadingMessages}
                              className={cn(
                                "flex-1",
                                isLight
                                  ? "bg-white border border-gray-300 text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500 disabled:opacity-50"
                                  : "bg-slate-700 border-slate-600 text-white placeholder:text-slate-400 focus:border-blue-500 focus:ring-blue-500 disabled:opacity-50"
                              )}
                            />

                            {/* 🎤 Voice button (start/stop recognition) */}
                            <Button
                              type="button"
                              size="icon"
                              onClick={handleToggleRecording}
                              disabled={
                                !isAudioSupported ||
                                isThinking ||
                                loadingMessages
                              }
                              className={cn(
                                "disabled:opacity-50 disabled:cursor-not-allowed",
                                isLight
                                  ? "bg-white hover:bg-white text-gray-800"
                                  : "bg-slate-700 hover:bg-slate-600 text-slate-100"
                              )}
                              title={
                                !isAudioSupported
                                  ? "Voice recognition not supported in this browser"
                                  : isRecording
                                  ? "Stop listening"
                                  : "Start voice input"
                              }
                            >
                              {isRecording ? (
                                <Square className="h-4 w-4" strokeWidth={2.5} />
                              ) : (
                                <Mic className="w-4 h-4" />
                              )}
                            </Button>

                            {/* 📤 Send button (unchanged: sends whatever is in newMessage) */}
                            <Button
                              onClick={handleSendMessage}
                              disabled={
                                !newMessage.trim() ||
                                isThinking ||
                                loadingMessages
                              }
                              size="sm"
                              className={cn(
                                "disabled:opacity-50 disabled:cursor-not-allowed",
                                isLight
                                  ? "bg-blue-600 hover:bg-blue-600 text-white"
                                  : "bg-blue-600 hover:bg-blue-700 text-white"
                              )}
                            >
                              <Send className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Right Sidebar - Properties Panel (Floating) */}
        {isPropertiesPanelOpen && selectedNode && (
          <Card
            className={cn(
              "absolute right-4 top-20 w-96 shadow-lg z-20 border max-h-[calc(100vh-80px)] flex flex-col",
              isLight
                ? "bg-white border-slate-200 text-slate-900"
                : "bg-slate-800 border-slate-700 text-slate-100"
            )}
          >
            {/* Header */}
            <div
              className={cn(
                "flex items-center justify-between p-4 rounded-t-lg flex-shrink-0 border-b",
                isLight
                  ? "bg-gray-50 border-gray-200"
                  : "bg-slate-700 border-slate-600"
              )}
            >
              <div className="flex flex-col items-start justify-start space-x-2">
                <h3
                  className={cn(
                    "font-semibold",
                    isLight ? "text-slate-900" : "text-white"
                  )}
                >
                  {/* {selectedNode.type} */}
                  {(selectedNode.data as any).label}
                </h3>
                <h5
                  className={cn(
                    "text-sm",
                    isLight ? "text-gray-500" : "text-slate-300"
                  )}
                  style={{ marginLeft: 0 }}
                >
                  Node Properties
                </h5>
              </div>
              <div className="flex items-center space-x-2 justify-end">
                <div className="flex space-x-2">
                  <Button
                    onClick={handleUpdateNode}
                    size="sm"
                    className={cn(
                      "flex-1 text-white",
                      "bg-blue-600 hover:bg-blue-700"
                    )}
                  >
                    <SaveIcon className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={closePropertiesPanel}
                  className={cn(
                    "h-8 w-8 p-0",
                    isLight
                      ? "text-slate-500 hover:bg-gray-200 hover:text-slate-900"
                      : "hover:bg-slate-600 text-slate-300 hover:text-white"
                  )}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Tabs */}
            <div
              className={cn(
                "flex border-b flex-shrink-0",
                isLight ? "border-gray-200" : "border-slate-600"
              )}
            >
              {["Data", "Data Inputs", "Data Outputs", "Out Pins"].map(
                (tab) => (
                  <button
                    key={tab}
                    className={cn(
                      "px-4 py-2 text-sm font-medium",
                      selectedTab === tab
                        ? isLight
                          ? "text-blue-600 border-b-2 border-blue-500"
                          : "text-white border-b-2 border-blue-500"
                        : isLight
                        ? "text-gray-500 hover:text-gray-800"
                        : "text-slate-400 hover:text-white"
                    )}
                    onClick={() => setSelectedTab(tab)}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>

            {/* Content */}
            <div className="p-4 overflow-y-auto flex-1 min-h-0">
              {selectedTab === "Data" && (
                <div className="space-y-4">
                  {/* Webhook Node Properties - Special handling for Webhook node */}
                  {selectedNode.type === "Webhook" ? (
                    <WebhookNodeProperties
                      workflowId={workflowId}
                      nodeId={selectedNode.id}
                      nodeData={{
                        ...selectedNode.data,
                        ...nodeDraft,
                        configuration: {
                          ...(selectedNode.data as any).configuration,
                          ...(nodeDraft?.configuration as any),
                        },
                      }}
                      onDataChange={(data) => {
                        handleNodeDataChange("label", data.label);
                        handleNodeDataChange("configuration", data.configuration);
                      }}
                      isLight={isLight}
                    />
                  ) : (
                    <>
                      {/* Basic Properties */}
                      <div>
                        <Label
                          htmlFor="node-label"
                          className={cn(
                            "text-sm font-medium",
                            isLight ? "text-slate-700" : "text-slate-300"
                          )}
                        >
                          Label
                        </Label>
                        <Input
                          id="node-label"
                          value={
                            (nodeDraft?.label as any) ??
                            ((selectedNode.data as any).label || "")
                          }
                          onChange={(e) =>
                            handleNodeDataChange("label", e.target.value)
                          }
                          className={cn(
                            "mt-1",
                            isLight
                              ? "bg-white border-gray-300 text-slate-900 placeholder:text-gray-400"
                              : "bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                          )}
                          placeholder="Enter node label"
                        />
                      </div>

                      {/* Dynamic node-specific fields based on API response */}
                      {(() => {
                        // Use nodeType from data as primary source, fallback to type
                        const nodeTypeId = (selectedNode.data as any)?.nodeType || selectedNode.type;
                        const nodeTypeData = nodeTypes.find(
                          (nt) => nt.id === nodeTypeId
                        );
                        if (!nodeTypeData?.fields) return null;

                    return (
                      <div className="space-y-3">
                        {nodeTypeData.fields.map((field) => (
                          <div key={field.id}>
                            <Label
                              htmlFor={field.id}
                              className={cn(
                                "text-sm font-medium",
                                isLight ? "text-slate-700" : "text-slate-300"
                              )}
                            >
                              {field.label}
                            </Label>

                            {/* WorkflowExecute special case */}
                            {selectedNode.type === "WorkflowExecute" &&
                            field.id === "workflow_id" ? (
                              <Select
                                value={
                                  (nodeDraft?.fields?.[field.id] as any) ??
                                  ((selectedNode.data as any).fields?.[
                                    field.id
                                  ] ||
                                    "")
                                }
                                onValueChange={(value) => {
                                  const updatedFields = {
                                    ...(nodeDraft?.fields ||
                                      (selectedNode.data as any).fields),
                                    [field.id]: value,
                                  };
                                  handleNodeDataChange("fields", updatedFields);
                                }}
                              >
                                <SelectTrigger
                                  className={cn(
                                    "mt-1",
                                    isLight
                                      ? "bg-white border-gray-300 text-slate-900"
                                      : "bg-slate-700 border-slate-600 text-white"
                                  )}
                                >
                                  <SelectValue placeholder="Select a workflow" />
                                </SelectTrigger>
                                <SelectContent
                                  className={cn(
                                    isLight
                                      ? "bg-white border-gray-300 text-slate-900"
                                      : "bg-slate-700 border-slate-600 text-white"
                                  )}
                                >
                                  {(() => {
                                    const availableWorkflows = workflows.filter(
                                      (workflow) => workflow.id !== workflowId
                                    );

                                    return availableWorkflows.length > 0 ? (
                                      availableWorkflows.map((workflow) => (
                                        <SelectItem
                                          key={workflow.id}
                                          value={workflow.id}
                                        >
                                          {workflow.name}
                                        </SelectItem>
                                      ))
                                    ) : (
                                      <SelectItem value="no-workflows" disabled>
                                        No other workflows available
                                      </SelectItem>
                                    );
                                  })()}
                                </SelectContent>
                              </Select>
                            ) : selectedNode.type === "AgentExecute" &&
                            field?.label === "Target Agent" ? (
                              <Select
                                value={
                                  (nodeDraft?.fields?.[field.id] as any) ??
                                  ((selectedNode.data as any).fields?.[
                                    field.id
                                  ] ||
                                    "")
                                }
                                onValueChange={(value) => {
                                  const currentFields = nodeDraft?.fields ||
                                    (selectedNode.data as any).fields || {};
                                  
                                  // Find the Target Workflow field and clear it
                                  const nodeTypeId = (selectedNode.data as any)?.nodeType || selectedNode.type;
                                  const nodeTypeData = nodeTypes.find(
                                    (nt) => nt.id === nodeTypeId
                                  );
                                  const targetWorkflowField = nodeTypeData?.fields?.find(
                                    (f) => f.label === "Target Workflow (Optional)"
                                  );
                                  
                                  const updatedFields = {
                                    ...currentFields,
                                    [field.id]: value,
                                    // Clear Target Workflow if it exists
                                    ...(targetWorkflowField ? { [targetWorkflowField.id]: "" } : {}),
                                  };
                                  
                                  handleNodeDataChange("fields", updatedFields);
                                  
                                  // Update selected agent and load workflows
                                  setSelectedAgentId(value);
                                  loadAgentWorkflows(value);
                                }}
                              >
                                <SelectTrigger
                                  className={cn(
                                    "mt-1",
                                    isLight
                                      ? "bg-white border-gray-300 text-slate-900"
                                      : "bg-slate-700 border-slate-600 text-white"
                                  )}
                                >
                                  <SelectValue placeholder="Select an agent" />
                                </SelectTrigger>
                                <SelectContent
                                  className={cn(
                                    isLight
                                      ? "bg-white border-gray-300 text-slate-900"
                                      : "bg-slate-700 border-slate-600 text-white"
                                  )}
                                >
                                  {agentsLoading ? (
                                    <SelectItem value="loading" disabled>
                                      Loading agents...
                                    </SelectItem>
                                  ) : agents.length > 0 ? (
                                    agents.map((agent) => (
                                      <SelectItem
                                        key={agent.agent_id}
                                        value={agent.agent_id}
                                      >
                                        {agent.name}
                                      </SelectItem>
                                    ))
                                  ) : (
                                    <SelectItem value="no-agents" disabled>
                                      No agents available
                                    </SelectItem>
                                  )}
                                </SelectContent>
                              </Select>
                            ) : selectedNode.type === "AgentExecute" &&
                              field?.label === "Target Workflow (Optional)" ? (
                              <Select
                                value={
                                  (nodeDraft?.fields?.[field.id] as any) ??
                                  ((selectedNode.data as any).fields?.[
                                    field.id
                                  ] ||
                                    "")
                                }
                                onValueChange={(value) => {
                                  const updatedFields = {
                                    ...(nodeDraft?.fields ||
                                      (selectedNode.data as any).fields),
                                    [field.id]: value,
                                  };
                                  handleNodeDataChange("fields", updatedFields);
                                }}
                                disabled={!selectedAgentId || agentWorkflowsLoading}
                              >
                                <SelectTrigger
                                  className={cn(
                                    "mt-1",
                                    isLight
                                      ? "bg-white border-gray-300 text-slate-900"
                                      : "bg-slate-700 border-slate-600 text-white"
                                  )}
                                >
                                  <SelectValue placeholder="Select a workflow" />
                                </SelectTrigger>
                                <SelectContent
                                  className={cn(
                                    isLight
                                      ? "bg-white border-gray-300 text-slate-900"
                                      : "bg-slate-700 border-slate-600 text-white"
                                  )}
                                >
                                  {agentWorkflowsLoading ? (
                                    <SelectItem value="loading" disabled>
                                      Loading workflows...
                                    </SelectItem>
                                  ) : !selectedAgentId ? (
                                    <SelectItem value="no-agent" disabled>
                                      Please select an agent first
                                    </SelectItem>
                                  ) : (() => {
                                    // Filter out current workflow if selected agent is current agent
                                    const availableWorkflows = selectedAgentId === agentId
                                      ? agentWorkflows.filter((workflow) => workflow.id !== workflowId)
                                      : agentWorkflows;
                                    
                                    return availableWorkflows.length > 0 ? (
                                      availableWorkflows.map((workflow) => (
                                        <SelectItem
                                          key={workflow.id}
                                          value={workflow.id}
                                        >
                                          {workflow.name}
                                        </SelectItem>
                                      ))
                                    ) : (
                                      <SelectItem value="no-workflows" disabled>
                                        No workflows available for this agent
                                      </SelectItem>
                                    );
                                  })()}
                                </SelectContent>
                              </Select>
                            ) : field.type === "Text" ? (
                              <Textarea
                                id={field.id}
                                value={
                                  (nodeDraft?.fields?.[field.id] as any) ??
                                  ((selectedNode.data as any).fields?.[
                                    field.id
                                  ] ||
                                    "")
                                }
                                onChange={(e) => {
                                  const updatedFields = {
                                    ...(nodeDraft?.fields ||
                                      (selectedNode.data as any).fields),
                                    [field.id]: e.target.value,
                                  };
                                  handleNodeDataChange("fields", updatedFields);
                                }}
                                className={cn(
                                  "mt-1",
                                  isLight
                                    ? "bg-white border-gray-300 text-slate-900 placeholder:text-gray-400"
                                    : "bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                                )}
                                rows={2}
                                placeholder={`Enter ${field.label.toLowerCase()}`}
                              />
                            ) : field.type === "Number" ? (
                              <Input
                                id={field.id}
                                value={
                                  (nodeDraft?.fields?.[field.id] as any) ??
                                  ((selectedNode.data as any).fields?.[
                                    field.id
                                  ] ||
                                    "")
                                }
                                onChange={(e) => {
                                  const updatedFields = {
                                    ...(nodeDraft?.fields ||
                                      (selectedNode.data as any).fields),
                                    [field.id]: e.target.value,
                                  };
                                  handleNodeDataChange("fields", updatedFields);
                                }}
                                className={cn(
                                  "mt-1",
                                  isLight
                                    ? "bg-white border-gray-300 text-slate-900 placeholder:text-gray-400"
                                    : "bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                                )}
                                type="number"
                                placeholder={`Enter ${field.label.toLowerCase()}`}
                              />
                            ) : field.type === "SingleLine" ? (
                              <Input
                                id={field.id}
                                value={
                                  (nodeDraft?.fields?.[field.id] as any) ??
                                  ((selectedNode.data as any).fields?.[
                                    field.id
                                  ] ||
                                    "")
                                }
                                onChange={(e) => {
                                  const updatedFields = {
                                    ...(nodeDraft?.fields ||
                                      (selectedNode.data as any).fields),
                                    [field.id]: e.target.value,
                                  };
                                  handleNodeDataChange("fields", updatedFields);
                                }}
                                className={cn(
                                  "mt-1",
                                  isLight
                                    ? "bg-white border-gray-300 text-slate-900 placeholder:text-gray-400"
                                    : "bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                                )}
                                placeholder={`Enter ${field.label.toLowerCase()}`}
                              />
                            ) : field.type === "SingleSelect" &&
                              field.options ? (
                              <Select
                                value={
                                  (nodeDraft?.fields?.[field.id] as any) ??
                                  ((selectedNode.data as any).fields?.[
                                    field.id
                                  ] ||
                                    field.options[0])
                                }
                                onValueChange={(value) => {
                                  const updatedFields = {
                                    ...(nodeDraft?.fields ||
                                      (selectedNode.data as any).fields),
                                    [field.id]: value,
                                  };
                                  handleNodeDataChange("fields", updatedFields);
                                }}
                              >
                                <SelectTrigger
                                  className={cn(
                                    "mt-1",
                                    isLight
                                      ? "bg-white border-gray-300 text-slate-900"
                                      : "bg-slate-700 border-slate-600 text-white"
                                  )}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent
                                  className={cn(
                                    isLight
                                      ? "bg-white border-gray-300 text-slate-900"
                                      : "bg-slate-700 border-slate-600 text-white"
                                  )}
                                >
                                  {field.options.map((option) => (
                                    <SelectItem key={option} value={option}>
                                      {option}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            ) : (
                              <Input
                                id={field.id}
                                value={
                                  (selectedNode.data as any).fields?.[
                                    field.id
                                  ] || ""
                                }
                                onChange={(e) => {
                                  const updatedFields = {
                                    ...(selectedNode.data as any).fields,
                                    [field.id]: e.target.value,
                                  };
                                  handleNodeDataChange("fields", updatedFields);
                                }}
                                className={cn(
                                  "mt-1",
                                  isLight
                                    ? "bg-white border-gray-300 text-slate-900 placeholder:text-gray-400"
                                    : "bg-slate-700 border-slate-600 text-white placeholder:text-slate-400"
                                )}
                                placeholder={`Enter ${field.label.toLowerCase()}`}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                    </>
                  )}
                </div>
              )}

              {/* Data Inputs */}
              {selectedTab === "Data Inputs" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label
                      className={cn(
                        "text-sm font-medium",
                        isLight ? "text-slate-700" : "text-slate-300"
                      )}
                    >
                      Input Pins
                    </Label>
                    {!addingPin || addingPin.type !== "input" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddPin("input")}
                        className={cn(
                          "h-8 px-2 text-xs",
                          isLight
                            ? "border-gray-300 text-slate-700 hover:bg-gray-100"
                            : "border-slate-600 text-slate-300 hover:bg-slate-700"
                        )}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Add Input
                      </Button>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Input
                          value={addingPin.value}
                          onChange={(e) =>
                            setAddingPin({
                              ...addingPin,
                              value: e.target.value,
                            })
                          }
                          placeholder="Enter pin name"
                          className={cn(
                            "h-8 w-32 text-xs",
                            isLight
                              ? "bg-white border-gray-300 text-slate-900"
                              : "bg-slate-700 border-slate-600 text-white"
                          )}
                          autoFocus
                        />
                        <Button
                          onClick={handleSubmitPin}
                          size="sm"
                          className="h-8 px-2 text-xs bg-green-600 hover:bg-green-700 text-white"
                        >
                          ✓
                        </Button>
                        <Button
                          onClick={handleCancelPin}
                          size="sm"
                          variant="outline"
                          className={cn(
                            "h-8 px-2 text-xs",
                            isLight
                              ? "border-gray-300 text-slate-700 hover:bg-gray-100"
                              : "border-slate-600 text-slate-300 hover:bg-slate-700"
                          )}
                        >
                          ✕
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(
                      (selectedNode.data as any).pinMappings?.input_pins || []
                    )?.map((pin: any, index: number) => {
                      const pinName =
                        typeof pin === "string" ? pin : pin.name || pin;
                      const nodeTypeId = (selectedNode.type ||
                        selectedNode.data.nodeType) as string;
                      const isDefault = isDefaultPin(
                        nodeTypeId,
                        "input_pins",
                        String(pinName)
                      );
                      const isEditing =
                        editingPin?.type === "input" &&
                        editingPin?.index === index;

                      return (
                        <div
                          key={pin.id || index}
                          className="flex items-center space-x-2"
                        >
                          {isEditing ? (
                            <>
                              <Input
                                value={editingPin.value}
                                onChange={(e) =>
                                  setEditingPin({
                                    ...editingPin,
                                    value: e.target.value,
                                  })
                                }
                                className={cn(
                                  "flex-1",
                                  isLight
                                    ? "bg-white border-gray-300 text-slate-900"
                                    : "bg-slate-700 border-slate-600 text-white"
                                )}
                                placeholder="Input pin name"
                                autoFocus
                              />
                              <Button
                                onClick={handleSaveEditPin}
                                size="sm"
                                className="h-8 px-2 text-xs bg-green-600 hover:bg-green-700 text-white"
                              >
                                ✓
                              </Button>
                              <Button
                                onClick={handleCancelEditPin}
                                size="sm"
                                variant="outline"
                                className={cn(
                                  "h-8 px-2 text-xs",
                                  isLight
                                    ? "border-gray-300 text-slate-700 hover:bg-gray-100"
                                    : "border-slate-600 text-slate-300 hover:bg-slate-700"
                                )}
                              >
                                ✕
                              </Button>
                            </>
                          ) : (
                            <>
                              <Input
                                value={pinName}
                                readOnly={true}
                                onDoubleClick={
                                  isDefault
                                    ? undefined
                                    : () => handleStartEditPin("input", index)
                                }
                                onClick={
                                  isDefault
                                    ? undefined
                                    : (e: React.MouseEvent) => {
                                        e.preventDefault();
                                        handleStartEditPin("input", index);
                                      }
                                }
                                className={cn(
                                  "flex-1",
                                  isDefault
                                    ? isLight
                                      ? "bg-gray-100 border-gray-300 text-gray-500 cursor-not-allowed"
                                      : "bg-slate-600 border-slate-500 text-slate-300 cursor-not-allowed"
                                    : isLight
                                    ? "bg-white border-gray-300 text-slate-900 cursor-pointer hover:bg-gray-50"
                                    : "bg-slate-700 border-slate-600 text-white cursor-pointer hover:bg-slate-600"
                                )}
                                placeholder={
                                  isDefault
                                    ? "Default input pin"
                                    : "Input pin name"
                                }
                              />
                              {isDefault ? (
                                <span
                                  className={cn(
                                    "text-xs px-2",
                                    isLight ? "text-gray-500" : "text-slate-400"
                                  )}
                                >
                                  Default
                                </span>
                              ) : (
                                <div className="flex items-center space-x-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleStartEditPin("input", index)
                                    }
                                    className={cn(
                                      "h-8 w-8 p-0",
                                      isLight
                                        ? "border-gray-300 text-slate-700 hover:bg-gray-100 hover:text-slate-900"
                                        : "border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                                    )}
                                    title="Edit pin name"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleRemovePin("input", index)
                                    }
                                    className={cn(
                                      "h-8 w-8 p-0",
                                      isLight
                                        ? "border-gray-300 text-slate-700 hover:bg-gray-100 hover:text-slate-900"
                                        : "border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                                    )}
                                    title="Delete pin"
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Data Outputs */}
              {selectedTab === "Data Outputs" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label
                      className={cn(
                        "text-sm font-medium",
                        isLight ? "text-slate-700" : "text-slate-300"
                      )}
                    >
                      Output Pins
                    </Label>
                    {!addingPin || addingPin.type !== "output" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddPin("output")}
                        className={cn(
                          "h-8 px-2 text-xs",
                          isLight
                            ? "border-gray-300 text-slate-700 hover:bg-gray-100"
                            : "border-slate-600 text-slate-300 hover:bg-slate-700"
                        )}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Add Output
                      </Button>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Input
                          value={addingPin.value}
                          onChange={(e) =>
                            setAddingPin({
                              ...addingPin,
                              value: e.target.value,
                            })
                          }
                          placeholder="Enter pin name"
                          className={cn(
                            "h-8 w-32 text-xs",
                            isLight
                              ? "bg-white border-gray-300 text-slate-900"
                              : "bg-slate-700 border-slate-600 text-white"
                          )}
                          autoFocus
                        />
                        <Button
                          onClick={handleSubmitPin}
                          size="sm"
                          className="h-8 px-2 text-xs bg-green-600 hover:bg-green-700 text-white"
                        >
                          ✓
                        </Button>
                        <Button
                          onClick={handleCancelPin}
                          size="sm"
                          variant="outline"
                          className={cn(
                            "h-8 px-2 text-xs",
                            isLight
                              ? "border-gray-300 text-slate-700 hover:bg-gray-100"
                              : "border-slate-600 text-slate-300 hover:bg-slate-700"
                          )}
                        >
                          ✕
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(
                      (selectedNode.data as any).pinMappings?.output_pins || []
                    )?.map((pin: any, index: number) => {
                      const pinName =
                        typeof pin === "string" ? pin : pin.name || pin;
                      const nodeTypeId = (selectedNode.type ||
                        selectedNode.data.nodeType) as string;
                      const isDefault = isDefaultPin(
                        nodeTypeId,
                        "output_pins",
                        String(pinName)
                      );
                      const isEditing =
                        editingPin?.type === "output" &&
                        editingPin?.index === index;

                      return (
                        <div
                          key={pin.id || index}
                          className="flex items-center space-x-2"
                        >
                          {isEditing ? (
                            <>
                              <Input
                                value={editingPin.value}
                                onChange={(e) =>
                                  setEditingPin({
                                    ...editingPin,
                                    value: e.target.value,
                                  })
                                }
                                className={cn(
                                  "flex-1",
                                  isLight
                                    ? "bg-white border-gray-300 text-slate-900"
                                    : "bg-slate-700 border-slate-600 text-white"
                                )}
                                placeholder="Output pin name"
                                autoFocus
                              />
                              <Button
                                onClick={handleSaveEditPin}
                                size="sm"
                                className="h-8 px-2 text-xs bg-green-600 hover:bg-green-700 text-white"
                              >
                                ✓
                              </Button>
                              <Button
                                onClick={handleCancelEditPin}
                                size="sm"
                                variant="outline"
                                className={cn(
                                  "h-8 px-2 text-xs",
                                  isLight
                                    ? "border-gray-300 text-slate-700 hover:bg-gray-100"
                                    : "border-slate-600 text-slate-300 hover:bg-slate-700"
                                )}
                              >
                                ✕
                              </Button>
                            </>
                          ) : (
                            <>
                              <Input
                                value={pinName}
                                readOnly={true}
                                onDoubleClick={
                                  isDefault
                                    ? undefined
                                    : () => handleStartEditPin("output", index)
                                }
                                onClick={
                                  isDefault
                                    ? undefined
                                    : (e: React.MouseEvent) => {
                                        e.preventDefault();
                                        handleStartEditPin("output", index);
                                      }
                                }
                                className={cn(
                                  "flex-1",
                                  isDefault
                                    ? isLight
                                      ? "bg-gray-100 border-gray-300 text-gray-500 cursor-not-allowed"
                                      : "bg-slate-600 border-slate-500 text-slate-300 cursor-not-allowed"
                                    : isLight
                                    ? "bg-white border-gray-300 text-slate-900 cursor-pointer hover:bg-gray-50"
                                    : "bg-slate-700 border-slate-600 text-white cursor-pointer hover:bg-slate-600"
                                )}
                                placeholder={
                                  isDefault
                                    ? "Default output pin"
                                    : "Output pin name"
                                }
                              />
                              {isDefault ? (
                                <span
                                  className={cn(
                                    "text-xs px-2",
                                    isLight ? "text-gray-500" : "text-slate-400"
                                  )}
                                >
                                  Default
                                </span>
                              ) : (
                                <div className="flex items-center space-x-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleStartEditPin("output", index)
                                    }
                                    className={cn(
                                      "h-8 w-8 p-0",
                                      isLight
                                        ? "border-gray-300 text-slate-700 hover:bg-gray-100 hover:text-slate-900"
                                        : "border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                                    )}
                                    title="Edit pin name"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleRemovePin("output", index)
                                    }
                                    className={cn(
                                      "h-8 w-8 p-0",
                                      isLight
                                        ? "border-gray-300 text-slate-700 hover:bg-gray-100 hover:text-slate-900"
                                        : "border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                                    )}
                                    title="Delete pin"
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Out Pins */}
              {selectedTab === "Out Pins" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label
                      className={cn(
                        "text-sm font-medium",
                        isLight ? "text-slate-700" : "text-slate-300"
                      )}
                    >
                      Out Pins (Next)
                    </Label>
                    {!addingPin || addingPin.type !== "out" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddPin("out")}
                        className={cn(
                          "h-8 px-2 text-xs",
                          isLight
                            ? "border-gray-300 text-slate-700 hover:bg-gray-100"
                            : "border-slate-600 text-slate-300 hover:bg-slate-700"
                        )}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Add Pin
                      </Button>
                    ) : (
                      <div className="flex items-center space-x-2">
                        <Input
                          value={addingPin.value}
                          onChange={(e) =>
                            setAddingPin({
                              ...addingPin,
                              value: e.target.value,
                            })
                          }
                          placeholder="Enter pin name"
                          className={cn(
                            "h-8 w-32 text-xs",
                            isLight
                              ? "bg-white border-gray-300 text-slate-900"
                              : "bg-slate-700 border-slate-600 text-white"
                          )}
                          autoFocus
                        />
                        <Button
                          onClick={handleSubmitPin}
                          size="sm"
                          className="h-8 px-2 text-xs bg-green-600 hover:bg-green-700 text-white"
                        >
                          ✓
                        </Button>
                        <Button
                          onClick={handleCancelPin}
                          size="sm"
                          variant="outline"
                          className={cn(
                            "h-8 px-2 text-xs",
                            isLight
                              ? "border-gray-300 text-slate-700 hover:bg-gray-100"
                              : "border-slate-600 text-slate-300 hover:bg-slate-700"
                          )}
                        >
                          ✕
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(
                      (selectedNode.data as any).pinMappings?.next_pins || []
                    )?.map((pin: any, index: number) => {
                      const pinName =
                        typeof pin === "string" ? pin : pin.name || pin;
                      const nodeTypeId = (selectedNode.type ||
                        selectedNode.data.nodeType) as string;
                      const isDefault = isDefaultPin(
                        nodeTypeId,
                        "next_pins",
                        String(pinName)
                      );
                      const isEditing =
                        editingPin?.type === "out" &&
                        editingPin?.index === index;

                      return (
                        <div
                          key={pin.id || index}
                          className="flex items-center space-x-2"
                        >
                          {isEditing ? (
                            <>
                              <Input
                                value={editingPin.value}
                                onChange={(e) =>
                                  setEditingPin({
                                    ...editingPin,
                                    value: e.target.value,
                                  })
                                }
                                className={cn(
                                  "flex-1",
                                  isLight
                                    ? "bg-white border-gray-300 text-slate-900"
                                    : "bg-slate-700 border-slate-600 text-white"
                                )}
                                placeholder="Next pin name"
                                autoFocus
                              />
                              <Button
                                onClick={handleSaveEditPin}
                                size="sm"
                                className="h-8 px-2 text-xs bg-green-600 hover:bg-green-700 text-white"
                              >
                                ✓
                              </Button>
                              <Button
                                onClick={handleCancelEditPin}
                                size="sm"
                                variant="outline"
                                className={cn(
                                  "h-8 px-2 text-xs",
                                  isLight
                                    ? "border-gray-300 text-slate-700 hover:bg-gray-100"
                                    : "border-slate-600 text-slate-300 hover:bg-slate-700"
                                )}
                              >
                                ✕
                              </Button>
                            </>
                          ) : (
                            <>
                              <Input
                                value={pinName}
                                readOnly={true}
                                onDoubleClick={
                                  isDefault
                                    ? undefined
                                    : () => handleStartEditPin("out", index)
                                }
                                onClick={
                                  isDefault
                                    ? undefined
                                    : (e: React.MouseEvent) => {
                                        e.preventDefault();
                                        handleStartEditPin("out", index);
                                      }
                                }
                                className={cn(
                                  "flex-1",
                                  isDefault
                                    ? isLight
                                      ? "bg-gray-100 border-gray-300 text-gray-500 cursor-not-allowed"
                                      : "bg-slate-600 border-slate-500 text-slate-300 cursor-not-allowed"
                                    : isLight
                                    ? "bg-white border-gray-300 text-slate-900 cursor-pointer hover:bg-gray-50"
                                    : "bg-slate-700 border-slate-600 text-white cursor-pointer hover:bg-slate-600"
                                )}
                                placeholder={
                                  isDefault
                                    ? "Default next pin"
                                    : "Next pin name"
                                }
                              />
                              {isDefault ? (
                                <span
                                  className={cn(
                                    "text-xs px-2",
                                    isLight ? "text-gray-500" : "text-slate-400"
                                  )}
                                >
                                  Default
                                </span>
                              ) : (
                                <div className="flex items-center space-x-1">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleStartEditPin("out", index)
                                    }
                                    className={cn(
                                      "h-8 w-8 p-0",
                                      isLight
                                        ? "border-gray-300 text-slate-700 hover:bg-gray-100 hover:text-slate-900"
                                        : "border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                                    )}
                                    title="Edit pin name"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleRemovePin("out", index)
                                    }
                                    className={cn(
                                      "h-8 w-8 p-0",
                                      isLight
                                        ? "border-gray-300 text-slate-700 hover:bg-gray-100 hover:text-slate-900"
                                        : "border-slate-600 text-slate-300 hover:bg-slate-600 hover:text-white"
                                    )}
                                    title="Delete pin"
                                  >
                                    <X className="w-3 h-3" />
                                  </Button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Footer strip */}
            <div
              className={cn(
                "p-2 rounded-b-lg border-t",
                isLight
                  ? "border-gray-200 bg-gray-50"
                  : "border-slate-600 bg-slate-700"
              )}
            ></div>
          </Card>
        )}

        {/* NodeEditor Dialog */}
        {nodeEditorData && (
          <NodeEditor
            nodeId={nodeEditorData.nodeId}
            nodeData={nodeEditorData.nodeData}
            nodeType={nodeEditorData.nodeType}
            position={nodeEditorData.position}
            onClose={() => setNodeEditorData(null)}
            onSave={(nodeId, updatedData) => {
              setNodes((nds) =>
                nds.map((node) =>
                  node.id === nodeId
                    ? { ...node, data: { ...node.data, ...updatedData } }
                    : node
                )
              );
            }}
          />
        )}

        {/* EdgeDetailsDialog - COMMENTED OUT: Connection details dialog is hidden */}
        {/* {edgeDetailsData && (() => {
                const sourceNode = nodes.find(n => n.id === edgeDetailsData.edge.source);
                const targetNode = nodes.find(n => n.id === edgeDetailsData.edge.target);
                const sourcePinLabel = sourceNode ? getPinLabelFromHandle(sourceNode, edgeDetailsData.edge.sourceHandle || '') : 'Unknown Pin';
                const targetPinLabel = targetNode ? getPinLabelFromHandle(targetNode, edgeDetailsData.edge.targetHandle || '') : 'Unknown Pin';

                return (
                    <EdgeDetailsDialog
                        edge={edgeDetailsData.edge}
                        sourceNodeLabel={sourceNode?.data.label}
                        targetNodeLabel={targetNode?.data.label}
                        sourcePinLabel={sourcePinLabel}
                        targetPinLabel={targetPinLabel}
                        onClose={() => {
                            setSelectedEdgeId(null);
                        }}
                        onDelete={handleDeleteEdge}
                    />
                );
            })()} */}

        {/* Debug Popup */}
        {debugPopupOpen && debugPopupNodeId && (
          <DebugPopup
            isOpen={debugPopupOpen}
            onClose={() => setDebugPopupOpen(false)}
            nodeId={debugPopupNodeId}
            nodeData={nodes.find((n) => n.id === debugPopupNodeId)?.data}
            pinValues={debugState.pinValues?.[debugPopupNodeId] || {}}
            position={debugPopupPosition}
            onDrag={handleDebugPopupDrag}
            onCanvasClick={onDebugCanvasClick}
          />
        )}

        {/* Debug Floating Window */}
        {isDebugMode && debugState.activeNodeId && (
          <div
            className={cn(
              "absolute top-20 right-4 w-96 rounded-lg shadow-lg z-30",
              isLight
                ? "bg-white border border-gray-300"
                : "bg-slate-800 border border-slate-600"
            )}
          >
            {/* Header */}
            <div
              className={cn(
                "p-4 border-b rounded-t-lg",
                isLight
                  ? "border-gray-200 bg-gray-50"
                  : "border-slate-600 bg-slate-800"
              )}
            >
              <div className="flex items-center justify-between">
                <h3
                  className={cn(
                    "font-semibold text-sm",
                    isLight ? "text-gray-900" : "text-white"
                  )}
                >
                  Current Node:{" "}
                  {nodes.find((n) => n.id === debugPanelNodeId)?.data?.label ||
                    "None"}
                </h3>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  <span
                    className={cn(
                      "text-xs",
                      isLight ? "text-gray-500" : "text-slate-300"
                    )}
                  >
                    Active
                  </span>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-4 max-h-[600px] overflow-y-auto">
              {/* Debug Values */}
              {(() => {
                const currentNodeId =
                  debugPanelNodeId || debugState.activeNodeId;
                const currentNode = nodes.find((n) => n.id === currentNodeId);
                const pinValues =
                  debugState.pinValues?.[currentNodeId]?.input_pins || {};

                if (!pinValues || Object.keys(pinValues).length === 0) {
                  return (
                    <div
                      className={cn(
                        "italic text-center py-8 text-sm",
                        isLight ? "text-gray-400" : "text-slate-400"
                      )}
                    >
                      No debug values available
                    </div>
                  );
                }

                const pinMappings =
                  currentNode?.data?.pinMappings?.input_pins || [];

                return Object.entries(pinValues).map(([pinId, value]) => {
                  const pinInfo = pinMappings.find((pin) => pin.id === pinId);
                  const pinLabel = pinInfo?.name || pinId;

                  if (value === null || value === "" || value === undefined) {
                    return (
                      <div key={pinId} className="mb-4">
                        <div
                          className={cn(
                            "text-sm font-medium mb-2",
                            isLight ? "text-gray-800" : "text-slate-200"
                          )}
                        >
                          {pinLabel}
                        </div>
                        <div
                          className={cn(
                            "rounded p-3 text-xs border min-h-[40px] flex items-center",
                            isLight
                              ? "bg-gray-100 text-gray-400 border-gray-200"
                              : "bg-slate-600 text-slate-400 border-slate-500"
                          )}
                        >
                          (empty)
                        </div>
                      </div>
                    );
                  }

                  const formatValue = (val: any) => {
                    if (typeof val === "string") {
                      try {
                        const parsed = JSON.parse(val);
                        return JSON.stringify(parsed, null, 2);
                      } catch {
                        return val;
                      }
                    } else if (typeof val === "object") {
                      return JSON.stringify(val, null, 2);
                    } else {
                      return String(val);
                    }
                  };

                  const formattedValue = formatValue(value);
                  const isJson =
                    typeof value === "object" ||
                    (typeof value === "string" &&
                      (value.startsWith("{") || value.startsWith("[")));

                  return (
                    <div key={pinId} className="mb-4">
                      <div
                        className={cn(
                          "text-sm font-medium mb-2",
                          isLight ? "text-gray-800" : "text-slate-200"
                        )}
                      >
                        {pinLabel}
                      </div>
                      <div
                        className={cn(
                          "rounded p-3 text-xs border min-h-[40px] max-h-[200px] overflow-y-auto whitespace-pre-wrap break-words",
                          isJson
                            ? isLight
                              ? "bg-gray-900 text-gray-100 font-mono border-gray-400"
                              : "bg-slate-700 text-slate-200 font-mono border-slate-500"
                            : isLight
                            ? "bg-gray-100 text-gray-800 border-gray-300"
                            : "bg-slate-600 text-slate-200 border-slate-500"
                        )}
                      >
                        {formattedValue}
                      </div>
                    </div>
                  );
                });
              })()}

              {/* Debug Actions */}
              <div
                className={cn(
                  "pt-4 border-t mt-2",
                  isLight ? "border-gray-200" : "border-slate-600"
                )}
              >
                <div className="flex space-x-2">
                  <Button
                    onClick={isExecutionCompleted ? cancelDebug : nextDebugStep}
                    disabled={isDebugLoading}
                    size="sm"
                    className={cn(
                      "flex-1 text-white",
                      isExecutionCompleted
                        ? "bg-purple-600 hover:bg-purple-700"
                        : isDebugLoading
                        ? "bg-blue-500 cursor-wait"
                        : "bg-blue-600 hover:bg-blue-700"
                    )}
                  >
                    {isDebugLoading
                      ? "Loading..."
                      : isExecutionCompleted
                      ? "Execution Completed"
                      : nextTargetNodes.size > 1
                      ? `Next Step (${nextTargetNodes.size})`
                      : "Next Step"}
                  </Button>
                  {!isExecutionCompleted && (
                    <Button
                      onClick={cancelDebug}
                      size="sm"
                      variant="outline"
                      className={cn(
                        "border text-sm",
                        isLight
                          ? "border-red-500 text-red-600 hover:bg-red-50 hover:text-red-700"
                          : "border-red-600 text-red-400 hover:bg-red-600 hover:text-white"
                      )}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Node Confirmation Dialog */}
        <Dialog
          open={isNodeDeleteDialogOpen}
          onOpenChange={setIsNodeDeleteDialogOpen}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Delete Node</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this node? This action cannot be
                undone and will also remove any connections to this node.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end space-x-2 mt-4">
              <Button
                variant="outline"
                onClick={() => setIsNodeDeleteDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleConfirmDelete}>
                Delete Node
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* New Workflow Dialog */}
        <Dialog
          open={showNewWorkflowDialog}
          onOpenChange={setShowNewWorkflowDialog}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Workflow</DialogTitle>
              <DialogDescription>
                Create a new workflow to automate your agent's behavior.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="workflow-name">Workflow Name</Label>
                <Input
                  id="workflow-name"
                  value={newWorkflowName}
                  onChange={(e) => setNewWorkflowName(e.target.value)}
                  placeholder="Enter workflow name"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="workflow-description">
                  Description (Optional)
                </Label>
                <Textarea
                  id="workflow-description"
                  value={newWorkflowDescription}
                  onChange={(e) => setNewWorkflowDescription(e.target.value)}
                  placeholder="Enter workflow description"
                  className="mt-1"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowNewWorkflowDialog(false);
                    setNewWorkflowName("");
                    setNewWorkflowDescription("");
                  }}
                  disabled={creatingWorkflow}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateWorkflow}
                  disabled={creatingWorkflow || !newWorkflowName.trim()}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {creatingWorkflow ? "Creating..." : "Create Workflow"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Delete Workflow Confirmation Dialog */}
        <Dialog
          open={isWorkflowDeleteDialogOpen}
          onOpenChange={setIsWorkflowDeleteDialogOpen}
        >
          <DialogContent className="max-w-md">
            <div className="flex flex-col items-center text-center space-y-6 py-6">
              {/* Animated Warning Icon */}
              <div className="relative">
                <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center animate-pulse">
                  <AlertTriangle className="w-10 h-10 text-red-600 dark:text-red-400" />
                </div>
                {/* Pulsing ring effect */}
                <div className="absolute inset-0 w-20 h-20 border-2 border-red-300 dark:border-red-700 rounded-full animate-ping opacity-75"></div>
              </div>

              {/* Workflow Icon with Delete Animation */}
              <div className="relative">
                <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                  <Workflow className="w-8 h-8 text-gray-600 dark:text-gray-400" />
                </div>
                {/* Animated delete line */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-full h-0.5 bg-red-500 transform rotate-45 animate-pulse"></div>
                </div>
              </div>

              <div className="space-y-2">
                <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                  Delete Workflow
                </DialogTitle>
                <DialogDescription className="text-gray-600 dark:text-gray-400">
                  Are you sure you want to delete{" "}
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    "{workflowToDelete?.name}"
                  </span>
                  ?
                </DialogDescription>
                <p className="text-sm text-gray-500 dark:text-gray-500">
                  This action cannot be undone. All nodes, connections, and
                  configurations in this workflow will be permanently deleted.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3 w-full">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsWorkflowDeleteDialogOpen(false);
                    setWorkflowToDelete(null);
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDeleteWorkflow}
                  disabled={isDeletingWorkflow}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  {isDeletingWorkflow ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Deleting...</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <Trash2 className="w-4 h-4" />
                      <span>Delete</span>
                    </div>
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

// Wrap with ReactFlowProvider
const WorkflowEditorWithProvider = (props: WorkflowEditorProps) => (
  <ReactFlowProvider>
    <WorkflowEditor {...props} />
  </ReactFlowProvider>
);

export default WorkflowEditorWithProvider;
