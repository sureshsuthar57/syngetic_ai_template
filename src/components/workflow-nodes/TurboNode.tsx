import { memo } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { getDynamicNodeWidth } from "@/utils/common";

export interface TurboNodeData extends Record<string, unknown> {
  label: string;
  description?: string;
  nodeType: string;
  icon?: React.ReactNode;
  status?: "default" | "running" | "completed" | "error";
  category?: string;
  inputPins?: Array<{ name: string; id: string } | string>;
  outputPins?: Array<{ name: string; id: string } | string>;
  outPins?: Array<{ name: string; id: string } | string>;
  triggerPins?: Array<{ name: string; id: string } | string>;
  pinMappings?: {
    input_pins: Array<{ name: string; id?: string }>;
    output_pins: Array<{ name: string; id?: string }>;
    next_pins: Array<{ name: string; id?: string }>;
    trigger_pins: Array<{ name: string; id?: string }>;
  };
  fields?: Record<string, string>;
  serverData?: any; // Store server response data
}

export interface TurboNodeProps extends NodeProps {
  data: TurboNodeData;
  isDarkMode?: boolean;
  isLight?: boolean;
  width?: number;
  height?: number;
  onDelete?: (nodeId: string) => void;
  isDebugMode?: boolean;
  debugState?: "pending" | "active" | "completed" | "error";
  isActiveNode?: boolean;
  isVisitedNode?: boolean;
  isNextTarget?: boolean;
  isCut?: boolean;
}

const TurboNode = memo(
  ({
    data,
    id,
    selected,
    isLight = false,
    width,
    height,
    onDelete,
    isDebugMode = false,
    debugState = "pending",
    isActiveNode = false,
    isVisitedNode = false,
    isNextTarget = false,
    isCut = false,
  }: TurboNodeProps) => {
    const isDarkMode = !isLight;

    const getStatusColor = (status: string) => {
      switch (status) {
        case "running":
          return "bg-yellow-400";
        case "completed":
          return "bg-green-400";
        case "error":
          return "bg-red-400";
        default:
          return "bg-slate-400";
      }
    };

    const getNodeStyling = () => {
      if (isCut) {
        return {
          backgroundColor: isDarkMode ? "#374151" : "#f3f4f6",
          borderColor: "#9ca3af",
          opacity: 0.5,
        };
      }

      if (isDebugMode) {
        if (isActiveNode) {
          return {
            backgroundColor: "#7c3aed",
            borderColor: "#5b21b6",
            boxShadow: "0 0 20px rgba(124, 58, 237, 0.4)",
          };
        } else if (isNextTarget) {
          return {
            backgroundColor: "#f59e0b",
            animation: "pulse 1.5s infinite",
            borderColor: "#d97706",
            boxShadow: "0 0 20px rgba(245, 158, 11, 0.5)",
          };
        } else if (isVisitedNode) {
          return {
            backgroundColor: "#3b82f6",
            borderColor: "#2563eb",
          };
        }
      }

      return {
        backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
        borderColor: selected ? "#3b82f6" : isDarkMode ? "#334155" : "#e2e8f0",
      };
    };

    const getBorderWidth = () => "2px";

    const nodeStyle = getNodeStyling();

    const getDebugBorderColor = () => {
      if (!isDebugMode) return "";
      switch (debugState) {
        case "active":
          return "ring-2 ring-green-400 ring-opacity-75";
        case "completed":
          return "ring-2 ring-blue-400 ring-opacity-75";
        case "error":
          return "ring-2 ring-red-400 ring-opacity-75";
        case "pending":
        default:
          return "ring-1 ring-slate-400 ring-opacity-50";
      }
    };

    const getDebugBackgroundColor = () => {
      if (!isDebugMode) return "";
      switch (debugState) {
        case "active":
          return "bg-green-500/10";
        case "completed":
          return "bg-blue-500/10";
        case "error":
          return "bg-red-500/10";
        case "pending":
        default:
          return "bg-slate-500/5";
      }
    };

    const getNodeIcon = (nodeType: string) => {
      const iconSize = "w-4 h-4";
      // ... keep your icon mapping exactly as before
      // for brevity, I assume you copy the same getNodeIcon code you had
      // (no theme-specific changes needed for icons)
      switch (nodeType) {
        case "Entry":
          return (
            <div
              className={`${iconSize} bg-gradient-to-r from-green-400 to-emerald-600 rounded-md flex items-center justify-center text-white text-xs font-bold`}
            >
              E
            </div>
          );
        // ... rest of cases unchanged
        default:
          return (
            <div
              className={`${iconSize} bg-gradient-to-r from-slate-400 to-slate-600 rounded-md flex items-center justify-center text-white text-xs font-bold`}
            >
              N
            </div>
          );
      }
    };

  
    return (
      <div className="relative group">
        <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-pink-500/20 via-purple-500/20 to-blue-500/20 opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
        {onDelete && (
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(id);
            }}
            className={cn(
              "absolute top-2 right-2 z-10 w-3.5 h-3.5 p-0 rounded-full",
              isLight
                ? "bg-slate-200/80 hover:bg-red-500/10 text-slate-800 hover:text-white"
                : "bg-slate-600/80 hover:bg-red-500/80 text-slate-300 hover:text-white",
              "opacity-0 group-hover:opacity-100 transition-all duration-200",
              "shadow-sm border border-slate-500/30 hover:border-red-400/50",
              "hover:scale-105 transform transition-transform",
              "flex items-center justify-center"
            )}
          >
            <Minus className="w-2 h-2" />
          </Button>
        )}
        <Card
          className={cn(
            "transition-all duration-200 border relative rounded-xl",
            selected &&
              (isLight
                ? "ring-1 ring-blue-500 ring-offset-1 ring-offset-white"
                : "ring-1 ring-blue-500 ring-offset-1 ring-offset-slate-900"),
            getDebugBorderColor(),
            getDebugBackgroundColor(),
            isDebugMode && isActiveNode && "node-gradient-active",
            isDebugMode && selected && !isActiveNode && "node-gradient-selected"
          )}
          style={{
            ...nodeStyle,
             width: getDynamicNodeWidth(data), 
            background: isDebugMode
              ? `linear-gradient(135deg, ${
                  isLight ? "rgba(255,255,255,0.95)" : "rgba(15, 23, 42, 0.95)"
                }, ${
                  isLight ? "rgba(243,244,246,0.95)" : "rgba(30, 41, 59, 0.95)"
                })`
              : `linear-gradient(135deg, ${isLight ? "#ffffff" : "#0f172a"}, ${
                  isLight ? "#f8fafc" : "#0b1220"
                })`,
            border: `${getBorderWidth()} solid ${nodeStyle.borderColor}`,
            borderRadius: "12px",
            backgroundClip: "padding-box",
            position: "relative",
            boxShadow: selected
              ? isLight
                ? "0 0 12px rgba(59,130,246,0.15)"
                : "0 0 12px rgba(59,130,246,0.35)"
              : "0 2px 4px rgba(0,0,0,0.08)",
          }}
        >
          {isDebugMode && isActiveNode && (
            <div
              className="absolute inset-0 rounded-xl pointer-events-none node-border-flowing"
              style={{
                background:
                  "linear-gradient(45deg, #8b5cf6, #3b82f6, #06b6d4, #10b981, #f59e0b, #ef4444, #8b5cf6)",
                backgroundSize: "400% 400%",
                padding: getBorderWidth(),
                WebkitMask:
                  "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                WebkitMaskComposite: "xor",
                maskComposite: "exclude",
                animation: "gradient-flow 3s ease infinite",
              }}
            />
          )}

          {isDebugMode && selected && !isActiveNode && (
            <div
              className="absolute inset-0 rounded-xl pointer-events-none node-border-flowing-selected"
              style={{
                background: "linear-gradient(45deg, #3b82f6, #1d4ed8, #3b82f6)",
                backgroundSize: "200% 200%",
                padding: getBorderWidth(),
                WebkitMask:
                  "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                WebkitMaskComposite: "xor",
                maskComposite: "exclude",
                animation: "gradient-flow 2s ease infinite",
              }}
            />
          )}

          {(!isDebugMode || (!isActiveNode && !selected)) && (
            <div
              className="absolute inset-0 rounded-xl pointer-events-none"
              style={{
                background: isLight
                  ? "linear-gradient(135deg, #e6eefc, #f6f9ff)"
                  : "linear-gradient(135deg, #8b5cf6, #3b82f6, #06b6d4)",
                padding: getBorderWidth(),
                WebkitMask:
                  "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                WebkitMaskComposite: "xor",
                maskComposite: "exclude",
              }}
            />
          )}

          <CardHeader className="pb-1 pt-2 px-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1">
                {getNodeIcon(data.nodeType)}
                <div className="min-w-0 flex-1">
                  <CardTitle
                    className={cn(
                      "text-[11px] font-medium break-words leading-tight",
                      isLight ? "text-slate-800" : "text-white"
                    )}
                  >
                    {data.label}
                  </CardTitle>

                  {data.nodeType === "API" && data.fields && (
                    <div
                      className={cn(
                        "mt-1 text-[9px]",
                        isLight ? "text-slate-600" : "text-slate-400"
                      )}
                    >
                      <div className="font-mono">
                        {data.fields.method && (
                          <span
                            className={cn(
                              "inline-block px-1 py-0.5 rounded text-[8px] font-semibold mr-1",
                              isLight
                                ? "bg-slate-200 text-slate-800"
                                : "bg-slate-700 text-slate-200"
                            )}
                          >
                            {data.fields.method}
                          </span>
                        )}
                        {data.fields.endpoint && (
                          <span
                            className={cn(
                              isLight
                                ? "text-slate-700 truncate block"
                                : "text-slate-300 truncate block"
                            )}
                          >
                            {data.fields.endpoint}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {isDebugMode && (
                <div
                  className={cn(
                    "w-2 h-2 rounded-full",
                    debugState === "active" && "bg-green-400 animate-pulse",
                    debugState === "completed" && "bg-blue-400",
                    debugState === "error" && "bg-red-400",
                    debugState === "pending" && "bg-slate-400"
                  )}
                />
              )}
            </div>
          </CardHeader>

          <CardContent className="pt-0 px-2 pb-2">
            <div
              className="relative"
              style={{
                minHeight:
                  40 +
                  18 *
                    Math.max(
                      (data.pinMappings?.trigger_pins?.length || 0) +
                        (data.pinMappings?.input_pins?.length || 0),
                      (data.pinMappings?.output_pins?.length || 0) +
                        (data.pinMappings?.next_pins?.length || 0)
                    ),
              }}
            >
              {[
                ...(data.pinMappings?.trigger_pins || []).map((pin, i) => ({
                  id: `start-${i}`,
                  type: "start",
                  label: pin.name,
                  isSystemPin: true,
                  isDefault: true,
                })),
                ...(data.pinMappings?.input_pins || []).map((pin, i) => ({
                  id: `input-${i}`,
                  type: "input",
                  label: pin.name,
                  isSystemPin: false,
                  isDefault: true,
                })),
              ].map((pin, index) => (
                <div
                  key={pin.id}
                  className="absolute left-0 right-0 flex items-center"
                  style={{ top: 40 + index * 18 }}
                >
                  <Handle
                    type="target"
                    position={Position.Left}
                    id={pin.id}
                    style={{ left: -10, transform: "none", top: 0 }}
                    className={cn(
                      "w-3 h-3 rounded-full !border-2 !border-white shadow-lg hover:scale-110 transition-transform",
                      pin.type === "start" &&
                        "!bg-gradient-to-r from-green-400 to-green-600",
                      pin.type === "input" &&
                        "!bg-gradient-to-r from-blue-400 to-blue-600"
                    )}
                  />
                  <span
                    className={cn(
                      "pl-2 text-[10px]",
                      isLight ? "text-slate-700" : "text-slate-300"
                    )}
                  >
                    {pin.label}
                  </span>
                </div>
              ))}

              <div
                className="absolute left-0 right-0 flex flex-col items-end justify-start gap-y-1"
                style={{ top: 40 }}
              >
                {(() => {
                  const rightPins: any[] = [];

                  (data.pinMappings?.next_pins || []).forEach((pin, i) => {
                    rightPins.push({
                      id: `out-${i}`,
                      type: "out",
                      label: pin.name,
                      isSystemPin: true,
                      isDefault: true,
                    });
                  });

                  (data.pinMappings?.output_pins || []).forEach((pin, i) => {
                    rightPins.push({
                      id: `output-${i}`,
                      type: "output",
                      label: pin.name,
                      isSystemPin: false,
                      isDefault: true,
                    });
                  });

                  return rightPins.map((pin, index2) => (
                    <div
                      key={pin.id}
                      className="absolute left-0 right-0 flex items-center justify-end"
                    >
                      <span
                        className={cn(
                          "pr-2 text-[10px]",
                          isLight ? "text-slate-700" : "text-slate-300"
                        )}
                      >
                        {pin.label}
                      </span>
                      <Handle
                        type="source"
                        position={Position.Right}
                        id={pin.id}
                        style={{ right: -10, transform: "none", top: 0 }}
                        className={cn(
                          "w-3 h-3 rounded-full !border-2 !border-white shadow-lg hover:scale-110 transition-transform",
                          pin.type === "output" &&
                            "!bg-gradient-to-r from-purple-400 to-purple-600",
                          pin.type === "out" &&
                            "!bg-gradient-to-r from-green-400 to-green-600"
                        )}
                      />
                    </div>
                  ));
                })()}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
);

TurboNode.displayName = "TurboNode";
export default TurboNode;
