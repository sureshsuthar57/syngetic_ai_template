import { memo, useState } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Settings, Plus, Minus } from 'lucide-react';
import { NodeTypeDefinition } from '@/services/nodeTypeService';

export interface BaseNodeData extends Record<string, unknown> {
    label: string;
    description?: string;
    nodeType: string;
    nodeTypeDefinition?: NodeTypeDefinition;
    triggerPins: Array<{ name: string; id: string }>;
    inputPins: Array<{ name: string; id: string }>;
    nextPins: Array<{ name: string; id: string }>;
    outputPins: Array<{ name: string; id: string }>;
    fields: Record<string, any>;
    isConfiguring?: boolean;
}

export interface BaseNodeProps extends NodeProps {
    data: BaseNodeData;
    onNodeConfigChange?: (nodeId: string, data: Partial<BaseNodeData>) => void;
}

const BaseNode = memo(({
    data,
    id,
    selected,
    onNodeConfigChange
}: BaseNodeProps) => {
    const [isConfiguring, setIsConfiguring] = useState((data as any)?.isConfiguring || false);

    const handleConfigToggle = () => {
        const newConfigState = !isConfiguring;
        setIsConfiguring(newConfigState);
        onNodeConfigChange?.(String(id), { isConfiguring: newConfigState });
    };

    const getPinColor = (pinType: string) => {
        switch (pinType) {
            case 'trigger':
                return '#ef4444'; // Red
            case 'input':
                return '#3b82f6'; // Blue
            case 'next':
                return '#10b981'; // Green
            case 'output':
                return '#f59e0b'; // Orange
            default:
                return '#6b7280'; // Gray
        }
    };

    const renderPin = (pin: { name: string; id: string }, type: string, position: Position, handleType: 'source' | 'target') => {
        const color = getPinColor(type);
        const handleId = `${id}-${type}-${pin.id}`;

        return (
            <div key={pin.id} className="flex items-center space-x-2 mb-1">
                {handleType === 'target' && (
                    <Handle
                        type="target"
                        position={position}
                        id={handleId}
                        className="w-3 h-3 !border-2 !border-white"
                        style={{ backgroundColor: color }}
                    />
                )}
                <Badge
                    variant="secondary"
                    className="text-xs px-2 py-1"
                    style={{ backgroundColor: color, color: 'white' }}
                >
                    {pin.name}
                </Badge>
                {handleType === 'source' && (
                    <Handle
                        type="source"
                        position={position}
                        id={handleId}
                        className="w-3 h-3 !border-2 !border-white"
                        style={{ backgroundColor: color }}
                    />
                )}
            </div>
        );
    };

    return (
        <Card className={`min-w-[200px] ${selected ? 'ring-2 ring-blue-500' : ''}`}>
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium">{(data as any)?.label || 'Node'}</CardTitle>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleConfigToggle}
                        className="h-6 w-6 p-0"
                    >
                        <Settings className="h-3 w-3" />
                    </Button>
                </div>
                {(data as BaseNodeData)?.description && (
                    <p className="text-xs text-muted-foreground">{(data as BaseNodeData).description}</p>
                )}
            </CardHeader>

            <CardContent className="pt-0">
                {/* Trigger Pins */}
                {(data as BaseNodeData)?.triggerPins?.length > 0 && (
                    <div className="mb-3">
                        <div className="text-xs font-medium text-muted-foreground mb-1">Triggers</div>
                        <div className="space-y-1">
                            {(data as BaseNodeData).triggerPins.map((pin) =>
                                renderPin(pin, 'trigger', Position.Top, 'target')
                            )}
                        </div>
                    </div>
                )}

                {/* Input Pins */}
                {(data as BaseNodeData)?.inputPins?.length > 0 && (
                    <div className="mb-3">
                        <div className="text-xs font-medium text-muted-foreground mb-1">Inputs</div>
                        <div className="space-y-1">
                            {(data as BaseNodeData).inputPins.map((pin) =>
                                renderPin(pin, 'input', Position.Left, 'target')
                            )}
                        </div>
                    </div>
                )}

                {/* Next Pins */}
                {(data as BaseNodeData)?.nextPins?.length > 0 && (
                    <div className="mb-3">
                        <div className="text-xs font-medium text-muted-foreground mb-1">Next</div>
                        <div className="space-y-1">
                            {(data as BaseNodeData).nextPins.map((pin) =>
                                renderPin(pin, 'next', Position.Bottom, 'source')
                            )}
                        </div>
                    </div>
                )}

                {/* Output Pins */}
                {(data as BaseNodeData)?.outputPins?.length > 0 && (
                    <div className="mb-3">
                        <div className="text-xs font-medium text-muted-foreground mb-1">Outputs</div>
                        <div className="space-y-1">
                            {(data as BaseNodeData).outputPins.map((pin) =>
                                renderPin(pin, 'output', Position.Right, 'source')
                            )}
                        </div>
                    </div>
                )}

                {/* Configuration Panel */}
                {isConfiguring && (data as BaseNodeData)?.nodeTypeDefinition && (
                    <div className="mt-3 pt-3 border-t border-border">
                        <div className="text-xs font-medium text-muted-foreground mb-2">Configuration</div>
                        <div className="space-y-2">
                            {(data as BaseNodeData).nodeTypeDefinition.fields.map((field) => (
                                <div key={field.id} className="text-xs">
                                    <label className="block text-muted-foreground mb-1">{field.label}</label>
                                    {field.type === 'SingleLine' && (
                                        <input
                                            type="text"
                                            className="w-full px-2 py-1 text-xs border rounded"
                                            value={(data as BaseNodeData).fields[field.id] || ''}
                                            onChange={(e) => onNodeConfigChange?.(String(id), {
                                                fields: { ...(data as BaseNodeData).fields, [field.id]: e.target.value }
                                            })}
                                        />
                                    )}
                                    {field.type === 'SingleSelect' && (
                                        <select
                                            className="w-full px-2 py-1 text-xs border rounded"
                                            value={(data as BaseNodeData).fields[field.id] || ''}
                                            onChange={(e) => onNodeConfigChange?.(String(id), {
                                                fields: { ...(data as BaseNodeData).fields, [field.id]: e.target.value }
                                            })}
                                        >
                                            <option value="">Select...</option>
                                            {field.options?.map((option) => (
                                                <option key={option} value={option}>{option}</option>
                                            ))}
                                        </select>
                                    )}
                                    {field.type === 'Text' && (
                                        <textarea
                                            className="w-full px-2 py-1 text-xs border rounded"
                                            rows={2}
                                            value={(data as BaseNodeData).fields[field.id] || ''}
                                            onChange={(e) => onNodeConfigChange?.(String(id), {
                                                fields: { ...(data as BaseNodeData).fields, [field.id]: e.target.value }
                                            })}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
});

BaseNode.displayName = 'BaseNode';

export default BaseNode;

