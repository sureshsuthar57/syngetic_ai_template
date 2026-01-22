import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, Bug } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DebugPopupProps {
    isOpen: boolean;
    onClose: () => void;
    nodeId: string | null;
    nodeData: any;
    pinValues: Record<string, any>;
    position: { x: number; y: number };
    onDrag?: (position: { x: number; y: number }) => void;
    onCanvasClick?: () => void;
}

const DebugPopup: React.FC<DebugPopupProps> = ({
    isOpen,
    onClose,
    nodeId,
    nodeData,
    pinValues,
    position,
    onDrag,
    onCanvasClick
}) => {
    if (!isOpen || !nodeId) return null;

    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [currentPosition, setCurrentPosition] = useState(position);

    // Update position when prop changes (unless dragging)
    useEffect(() => {
        if (!isDragging) {
            setCurrentPosition(position);
        }
    }, [position, isDragging]);

    const handleMouseDown = (e: React.MouseEvent) => {
        setIsDragging(true);
        setDragStart({
            x: e.clientX - currentPosition.x,
            y: e.clientY - currentPosition.y
        });
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (!isDragging) return;

        const newPosition = {
            x: Math.max(0, Math.min(window.innerWidth - 320, e.clientX - dragStart.x)),
            y: Math.max(0, Math.min(window.innerHeight - 200, e.clientY - dragStart.y))
        };

        setCurrentPosition(newPosition);
        onDrag?.(newPosition);
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    useEffect(() => {
        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
            return () => {
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
            };
        }
    }, [isDragging, dragStart]);

    const formatValue = (value: any): string => {
        if (value === null || value === undefined) return 'null';
        if (typeof value === 'string') return value;
        if (value === '') return '(empty)';
        if (Array.isArray(value)) return JSON.stringify(value, null, 2);
        if (typeof value === 'object') return JSON.stringify(value, null, 2);
        return String(value);
    };

    const renderPinValues = () => {
        if (!pinValues || Object.keys(pinValues).length === 0) {
            return <div className="text-slate-400 italic text-center py-8">No debug data available for this node</div>;
        }

        // Get pin mappings from the node data
        const pinMappings = nodeData?.pinMappings?.input_pins || [];

        return Object.entries(pinValues).map(([pinId, value]) => {
            // Find the pin label from the node's pin mappings
            const pinInfo = pinMappings.find((pin: any) => pin.id === pinId);
            const pinLabel = pinInfo?.name || pinId; // Fallback to pinId if name not found

            // Handle null or empty values
            if (value === null || value === '' || value === undefined) {
                return (
                    <div key={pinId} className="mb-4">
                        <div className="text-sm font-medium text-slate-200 mb-2">{pinLabel}</div>
                        <div className="bg-slate-600 rounded p-3 text-xs text-slate-400 border border-slate-500 min-h-[40px] flex items-center">
                            (empty)
                        </div>
                    </div>
                );
            }

            // Format the value based on its type
            const formatValue = (val: any) => {
                if (typeof val === 'string') {
                    // Check if it's JSON
                    try {
                        const parsed = JSON.parse(val);
                        return JSON.stringify(parsed, null, 2);
                    } catch {
                        // Not JSON, return as text
                        return val;
                    }
                } else if (typeof val === 'object') {
                    return JSON.stringify(val, null, 2);
                } else {
                    return String(val);
                }
            };

            const formattedValue = formatValue(value);
            const isJson = typeof value === 'object' || (typeof value === 'string' && (value.startsWith('{') || value.startsWith('[')));

            return (
                <div key={pinId} className="mb-4">
                    <div className="text-sm font-medium text-slate-200 mb-2">{pinLabel}</div>
                    <div className={cn(
                        "rounded p-3 text-xs border min-h-[40px] max-h-[200px] overflow-y-auto",
                        isJson
                            ? "bg-slate-700 text-slate-200 font-mono border-slate-500 whitespace-pre-wrap break-words"
                            : "bg-slate-600 text-slate-200 border-slate-500 whitespace-pre-wrap break-words"
                    )}>
                        {formattedValue}
                    </div>
                </div>
            );
        });
    };

    return (
        <Card
            className={cn(
                "absolute w-96 shadow-lg z-30 border cursor-move",
                "bg-slate-800 border-slate-700 text-slate-100"
            )}
            style={{
                left: currentPosition.x,
                top: currentPosition.y
            }}
            onMouseDown={handleMouseDown}
        >
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <Bug className="w-4 h-4 text-green-400" />
                        <CardTitle className="text-sm">Debug Values</CardTitle>
                    </div>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClose}
                        className="h-6 w-6 p-0 hover:bg-slate-700 text-slate-300 hover:text-white"
                    >
                        <X className="w-3 h-3" />
                    </Button>
                </div>
                <div className="text-xs text-slate-400">
                    Node: {nodeData?.label || nodeId}
                </div>
            </CardHeader>

            <CardContent className="pt-0">
                <div className="max-h-[500px] overflow-y-auto">
                    {renderPinValues()}
                </div>
            </CardContent>
        </Card>
    );
};

export default DebugPopup;
