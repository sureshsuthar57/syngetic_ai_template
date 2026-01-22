import React, { memo, useState } from 'react';
import { BaseEdge, EdgeLabelRenderer, getBezierPath } from '@xyflow/react';
import { cn } from '@/lib/utils';
import {
    getConnectorLineStyle,
    getConnectorAnimationClass,
    shouldAnimateConnector,
    type ConnectorLineState,
    type EditorMode
} from './connectorTheme';
import './connectorAnimations.css';

interface TurboEdgeProps {
    id: string;
    sourceX: number;
    sourceY: number;
    targetX: number;
    targetY: number;
    sourcePosition?: any;
    targetPosition?: any;
    style?: any;
    markerEnd?: string;
    isDarkMode?: boolean;
    onEdgeHover?: (edgeId: string, position: { x: number; y: number }) => void;
    onEdgeLeave?: () => void;
    isDebugMode?: boolean;
    debugState?: 'pending' | 'active' | 'completed' | 'error';
    editorMode?: EditorMode;
    isConnectedToSelected?: boolean;
    isActiveInDebug?: boolean;
    isActivatedThisSession?: boolean;
    isSelected?: boolean;
    isThicknessEnabled?: boolean;
    thicknessLevel?: 'minimal' | '1x' | '2x' | '3x' | '4x' | '5x';
}

const TurboEdge = memo(({
    id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition,
    style = {}, markerEnd, isDarkMode = true, onEdgeHover, onEdgeLeave,
    isDebugMode = false, debugState = 'pending', editorMode = 'edit',
    isConnectedToSelected = false, isActiveInDebug = false, isActivatedThisSession = false,
    isSelected = false, isThicknessEnabled = false, thicknessLevel = 'minimal',
}: TurboEdgeProps) => {
    const [isHovered, setIsHovered] = useState(false);
    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition,
    });

    // Create connector line state for theme system
    const connectorState: ConnectorLineState = {
        mode: editorMode,
        isConnectedToSelected,
        isActiveInDebug,
        isActivatedThisSession,
        debugState,
        isThicknessEnabled,
        thicknessLevel: thicknessLevel as 'minimal' | '1x' | '2x' | '3x' | '4x' | '5x'
    };

    // Get styling from theme system
    const connectorStyle = getConnectorLineStyle(connectorState);
    const animationClass = getConnectorAnimationClass(connectorState);
    // const shouldAnimate = shouldAnimateConnector(connectorState);

    // Calculate flow direction for debug mode
    const getFlowDirection = () => {
        if (!isActiveInDebug || !isActivatedThisSession) return '';

        // Calculate direction from source to target
        const dx = targetX - sourceX;
        const dy = targetY - sourceY;
        // const angle = Math.atan2(dy, dx) * (180 / Math.PI);

        return `connector-flowing-directional`;
    };

    const handleMouseEnter = (event: React.MouseEvent) => {
        setIsHovered(true);
        if (onEdgeHover) {
            onEdgeHover(id, { x: event.clientX, y: event.clientY });
        }
    };

    const handleMouseLeave = () => {
        setIsHovered(false);
        if (onEdgeLeave) {
            onEdgeLeave();
        }
    };

    // ---------- LINE COLOR LOGIC (DARK vs LIGHT) ----------
    // Start from theme styles
    const baseStyle: React.CSSProperties = {
        ...style,
        ...connectorStyle,
    };

    // In LIGHT MODE: enforce a clear solid blue line so it’s visible on white
    if (!isDarkMode) {
        baseStyle.stroke = '#2563eb'; // Tailwind blue-600
        baseStyle.strokeWidth = connectorStyle.strokeWidth ?? 2;
    }

    // Selected edge style (applies on both themes and overrides color)
    if (isSelected) {
        Object.assign(baseStyle, {
            stroke: '#8b5cf6',
            strokeWidth: 3,
            filter: 'drop-shadow(0 0 8px rgba(139, 92, 246, 0.6))'
        });
    }
    // -----------------------------------------------------

    return (
        <>
            <BaseEdge
                path={edgePath}
                markerEnd={markerEnd}
                style={baseStyle}
                className={cn(
                    'connector-line',
                    animationClass,
                    getFlowDirection(),
                    isSelected && 'ring-2 ring-purple-400 ring-opacity-50'
                )}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
            />

            {/* Show connection details on hover */}
            {isHovered && (
                <EdgeLabelRenderer>
                    <div
                        className={cn(
                            "absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-lg text-xs font-medium shadow-lg z-50",
                            isDarkMode
                                ? "bg-slate-800 text-white border border-slate-600"
                                : "bg-white text-slate-900 border border-slate-200"
                        )}
                        style={{
                            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
                        }}
                    >
                        <div className="flex items-center space-x-1">
                            <div className="w-2 h-2 bg-gradient-to-r from-blue-400 to-purple-600 rounded-full" />
                            <span className="text-xs">Connection</span>
                        </div>
                    </div>
                </EdgeLabelRenderer>
            )}

            <svg style={{ position: 'absolute', width: 0, height: 0 }}>
                <defs>
                    <linearGradient id="edge-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#3b82f6" />
                        <stop offset="50%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#ec4899" />
                    </linearGradient>
                    <marker
                        id="turbo-marker"
                        viewBox="0 0 10 10"
                        refX="9" refY="3.5" markerWidth="6" markerHeight="6" orient="auto"
                    >
                        <path d="M 0 0 L 10 3.5 L 0 7 z" fill="url(#edge-gradient)" />
                    </marker>
                </defs>
            </svg>
        </>
    );
});

TurboEdge.displayName = 'TurboEdge';
export default TurboEdge;
