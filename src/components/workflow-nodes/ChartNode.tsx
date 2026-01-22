import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Minus, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import ChartRenderer, { ChartData } from '@/components/ChartRenderer';

export interface ChartNodeData extends Record<string, unknown> {
    label: string;
    description?: string;
    nodeType: string;
    status?: 'default' | 'running' | 'completed' | 'error';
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
    chartData?: ChartData;
    serverData?: any;
}

export interface ChartNodeProps extends NodeProps {
    data: ChartNodeData;
    isDarkMode?: boolean;
    width?: number;
    height?: number;
    onDelete?: (nodeId: string) => void;
    isDebugMode?: boolean;
    debugState?: 'pending' | 'active' | 'completed' | 'error';
    isActiveNode?: boolean;
    isVisitedNode?: boolean;
    isNextTarget?: boolean;
    isCut?: boolean;
}

const ChartNode = memo(({
    data,
    id,
    selected,
    isDarkMode = true,
    width, height,
    onDelete,
    isDebugMode = false,
    debugState = 'pending',
    isActiveNode = false,
    isVisitedNode = false,
    isNextTarget = false,
    isCut = false
}: ChartNodeProps) => {
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'running': return 'bg-yellow-400';
            case 'completed': return 'bg-green-400';
            case 'error': return 'bg-red-400';
            default: return 'bg-slate-400';
        }
    };

    // Determine node styling based on debug state
    const getNodeStyling = () => {
        // Cut nodes have priority over debug states
        if (isCut) {
            return {
                backgroundColor: isDarkMode ? '#374151' : '#f3f4f6', // Grayed out
                borderColor: '#9ca3af', // Gray border
                opacity: 0.5
            };
        }

        if (isDebugMode) {
            if (isActiveNode) {
                return {
                    backgroundColor: '#7c3aed', // Purple for active (darker shade)
                    borderColor: '#5b21b6',
                    boxShadow: '0 0 20px rgba(124, 58, 237, 0.4)'
                };
            } else if (isNextTarget) {
                return {
                    backgroundColor: '#f59e0b', // Orange for next targets
                    animation: 'pulse 1.5s infinite',
                    borderColor: '#d97706',
                    boxShadow: '0 0 20px rgba(245, 158, 11, 0.5)'
                };
            } else if (isVisitedNode) {
                return {
                    backgroundColor: '#3b82f6', // Blue for visited
                    borderColor: '#2563eb'
                };
            }
        }

        // Default styling
        return {
            backgroundColor: isDarkMode ? '#1e293b' : '#ffffff',
            borderColor: selected ? '#3b82f6' : (isDarkMode ? '#334155' : '#e2e8f0')
        };
    };

    // Get border width - keep normal width in all modes
    const getBorderWidth = () => {
        return '2px'; // Keep normal borders in all modes
    };

    const nodeStyle = getNodeStyling();

    const getDebugBorderColor = () => {
        if (!isDebugMode) return '';
        switch (debugState) {
            case 'active': return 'ring-2 ring-green-400 ring-opacity-75';
            case 'completed': return 'ring-2 ring-blue-400 ring-opacity-75';
            case 'error': return 'ring-2 ring-red-400 ring-opacity-75';
            case 'pending':
            default: return 'ring-1 ring-slate-400 ring-opacity-50';
        }
    };

    const getDebugBackgroundColor = () => {
        if (!isDebugMode) return '';
        switch (debugState) {
            case 'active': return 'bg-green-500/10';
            case 'completed': return 'bg-blue-500/10';
            case 'error': return 'bg-red-500/10';
            case 'pending':
            default: return 'bg-slate-500/5';
        }
    };

    const getCategoryColor = (category: string) => {
        switch (category) {
            case 'Flow Control': return 'border-blue-500 text-blue-400';
            case 'Data Processing': return 'border-purple-500 text-purple-400';
            case 'External Services': return 'border-green-500 text-green-400';
            case 'Data Storage': return 'border-orange-500 text-orange-400';
            case 'Output': return 'border-pink-500 text-pink-400';
            case 'Data Visualization': return 'border-purple-500 text-purple-400';
            default: return 'border-slate-500 text-slate-400';
        }
    };

    return (
        <div className="relative group">
            {/* Glowing border effect */}
            <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan-500/20 via-blue-500/20 to-purple-500/20 opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

            {/* Delete button */}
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
                        "bg-slate-600/80 hover:bg-red-500/80 text-slate-300 hover:text-white",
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
                    "min-w-[200px] max-w-[300px] transition-all duration-200 border relative rounded-xl",
                    "bg-slate-900/90 border-slate-700 text-white",
                    selected && "ring-1 ring-cyan-500 ring-offset-1 ring-offset-slate-900",
                    getDebugBorderColor(),
                    getDebugBackgroundColor(),
                    // Flowing border classes
                    isDebugMode && isActiveNode && "node-gradient-active",
                    isDebugMode && selected && !isActiveNode && "node-gradient-selected"
                )}
                style={{
                    ...nodeStyle,
                    background: isDebugMode
                        ? `linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95))`
                        : 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.95))',
                    border: `${getBorderWidth()} solid ${nodeStyle.borderColor}`,
                    borderRadius: '12px',
                    backgroundClip: 'padding-box',
                    position: 'relative',
                    boxShadow: selected ? '0 0 12px rgba(6, 182, 212, 0.35)' : '0 2px 4px rgba(0,0,0,0.25)'
                }}
            >
                {/* Flowing gradient border overlay for active nodes */}
                {isDebugMode && isActiveNode && (
                    <div
                        className="absolute inset-0 rounded-xl pointer-events-none node-border-flowing"
                        style={{
                            background: 'linear-gradient(45deg, #8b5cf6, #3b82f6, #06b6d4, #10b981, #f59e0b, #ef4444, #8b5cf6)',
                            backgroundSize: '400% 400%',
                            padding: getBorderWidth(),
                            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                            WebkitMaskComposite: 'xor',
                            maskComposite: 'exclude',
                            animation: 'gradient-flow 3s ease infinite'
                        }}
                    />
                )}

                {/* Flowing gradient border overlay for selected nodes */}
                {isDebugMode && selected && !isActiveNode && (
                    <div
                        className="absolute inset-0 rounded-xl pointer-events-none node-border-flowing-selected"
                        style={{
                            background: 'linear-gradient(45deg, #3b82f6, #1d4ed8, #3b82f6)',
                            backgroundSize: '200% 200%',
                            padding: getBorderWidth(),
                            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                            WebkitMaskComposite: 'xor',
                            maskComposite: 'exclude',
                            animation: 'gradient-flow 2s ease infinite'
                        }}
                    />
                )}

                {/* Default gradient border overlay for non-debug or non-active nodes */}
                {(!isDebugMode || (!isActiveNode && !selected)) && (
                    <div
                        className="absolute inset-0 rounded-xl pointer-events-none"
                        style={{
                            background: 'linear-gradient(135deg, #06b6d4, #3b82f6, #8b5cf6)',
                            padding: getBorderWidth(),
                            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                            WebkitMaskComposite: 'xor',
                            maskComposite: 'exclude'
                        }}
                    />
                )}

                <CardHeader className="pb-2 pt-2 px-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 bg-gradient-to-r from-cyan-400 to-blue-600 rounded-md flex items-center justify-center text-white text-xs font-bold">
                                C
                            </div>
                            <div className="min-w-0 flex-1">
                                <CardTitle className="text-[12px] font-medium break-words leading-tight">{data.label}</CardTitle>
                                {/* Show API endpoint and method for API nodes */}
                                {data.nodeType === 'API' && data.fields && (
                                    <div className="mt-1 text-[9px] text-slate-400">
                                        <div className="font-mono">
                                            {data.fields.method && (
                                                <span className="inline-block px-1 py-0.5 bg-slate-700 rounded text-[8px] font-semibold mr-1">
                                                    {data.fields.method}
                                                </span>
                                            )}
                                            {data.fields.endpoint && (
                                                <span className="text-slate-300 truncate block">
                                                    {data.fields.endpoint}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        {/* Debug Status Indicator */}
                        {isDebugMode && (
                            <div className={cn(
                                "w-2 h-2 rounded-full",
                                debugState === 'active' && "bg-green-400 animate-pulse",
                                debugState === 'completed' && "bg-blue-400",
                                debugState === 'error' && "bg-red-400",
                                debugState === 'pending' && "bg-slate-400"
                            )} />
                        )}
                    </div>
                </CardHeader>

                <CardContent className="pt-0 px-3 pb-3">
                    {/* Chart Preview */}
                    {data.chartData ? (
                        <div className="mb-3">
                            <ChartRenderer
                                chartData={data.chartData}
                                className="!bg-transparent !border-none shadow-none"
                            />
                        </div>
                    ) : (
                        <div className="mb-3 h-32 bg-slate-800/50 rounded-lg border border-slate-600 flex items-center justify-center">
                            <div className="text-center">
                                <BarChart3 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                                <p className="text-xs text-slate-400">No chart data</p>
                            </div>
                        </div>
                    )}

                    {/* Pin Section */}
                    <div className="relative" style={{
                        minHeight: 20 + 18 * Math.max(
                            (data.pinMappings?.trigger_pins?.length || 0) + (data.pinMappings?.input_pins?.length || 0),
                            (data.pinMappings?.output_pins?.length || 0) + (data.pinMappings?.next_pins?.length || 0)
                        )
                    }}>
                        {/* Left side pins: Trigger pins (Start) + Input pins */}
                        {[
                            ...((data.pinMappings?.trigger_pins || []).map((pin, i) => ({ id: `start-${i}`, type: 'start', label: pin.name, isSystemPin: true, isDefault: true }))),
                            ...((data.pinMappings?.input_pins || []).map((pin, i) => ({ id: `input-${i}`, type: 'input', label: pin.name, isSystemPin: false, isDefault: true })))
                        ].map((pin, index) => (
                            <div key={pin.id} className="absolute left-0 right-0 flex items-center" style={{ top: 20 + index * 18 }}>
                                <Handle
                                    type="target"
                                    position={Position.Left}
                                    id={pin.id}
                                    style={{ left: -6, transform: 'none' }}
                                    className={cn(
                                        "w-3 h-3 rounded-full !border-2 !border-white shadow-lg hover:scale-110 transition-transform",
                                        pin.type === 'start' && "!bg-gradient-to-r from-green-400 to-green-600",
                                        pin.type === 'input' && "!bg-gradient-to-r from-blue-400 to-blue-600"
                                    )}
                                />
                                <span className="pl-3 text-[10px] text-slate-300">{pin.label}</span>
                            </div>
                        ))}

                        {/* Right side pins: Next pins + Output pins */}
                        {(() => {
                            const rightPins = [];

                            // Add all next pins from API data
                            (data.pinMappings?.next_pins || []).forEach((pin, i) => {
                                rightPins.push({ id: `out-${i}`, type: 'out', label: pin.name, isSystemPin: true, isDefault: true });
                            });

                            // Add all output pins from API data
                            (data.pinMappings?.output_pins || []).forEach((pin, i) => {
                                rightPins.push({ id: `output-${i}`, type: 'output', label: pin.name, isSystemPin: false, isDefault: true });
                            });

                            return rightPins.map((pin, index) => (
                                <div key={pin.id} className="absolute left-0 right-0 flex items-center justify-end" style={{ top: 20 + index * 18 }}>
                                    <span className="pr-3 text-[10px] text-slate-300">{pin.label}</span>
                                    <Handle
                                        type="source"
                                        position={Position.Right}
                                        id={pin.id}
                                        style={{ right: -6, transform: 'none' }}
                                        className={cn(
                                            "w-3 h-3 rounded-full !border-2 !border-white shadow-lg hover:scale-110 transition-transform",
                                            (pin.type === 'output') && "!bg-gradient-to-r from-purple-400 to-purple-600",
                                            (pin.type === 'out') && "!bg-gradient-to-r from-green-400 to-green-600"
                                        )}
                                    />
                                </div>
                            ));
                        })()}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
});

ChartNode.displayName = 'ChartNode';
export default ChartNode;

