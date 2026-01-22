/**
 * Connector Line Theme Configuration
 * Centralized styling tokens for connector lines in the Workflow Editor
 */

// Thickness constants
export const CONNECTOR_THICKNESS = {
    THIN: 0.3, // Even thinner for better edit mode experience
    HIGHLIGHT: 2.5,
    MINIMAL: 0.3,
    THICK_1X: 1.0,
    THICK_2X: 2.0,
    THICK_3X: 2.5,
    THICK_4X: 3.0,
    THICK_5X: 4.0,
} as const;

// Color constants
export const CONNECTOR_COLORS = {
    NEUTRAL: '#ACB5F2', // Very dark grayish-black for edit mode (thinner, more subdued)
    FLOW_GRAY: '#b5b5b5', // Gray for test run and inactive debug lines
    ACTIVE_GRADIENT: 'url(#edge-gradient)', // Existing gradient for active lines
    DEBUG_GRADIENT: 'url(#debug-gradient)', // New gradient for debug mode flowing lines
} as const;

// Editor modes
export type EditorMode = 'edit' | 'test-run' | 'debug';

// Connector line state
export interface ConnectorLineState {
    mode: EditorMode;
    isConnectedToSelected: boolean;
    isActiveInDebug: boolean;
    isActivatedThisSession: boolean;
    debugState?: 'pending' | 'active' | 'completed' | 'error';
    isThicknessEnabled?: boolean;
    thicknessLevel?: 'minimal' | '1x' | '2x' | '3x' | '4x' | '5x';
}

/**
 * Get the appropriate stroke width for a connector line based on its state
 */
export const getConnectorStrokeWidth = (state: ConnectorLineState): number => {
    const { mode, isConnectedToSelected, isActiveInDebug, debugState, isThicknessEnabled, thicknessLevel } = state;

    // Rule: Thickness setting does not apply in debug mode - use default debug thickness
    if (mode === 'debug') {
        if (isActiveInDebug) {
            switch (debugState) {
                case 'active': return 3;
                case 'completed': return 2;
                case 'error': return 3;
                case 'pending':
                default: return CONNECTOR_THICKNESS.THIN;
            }
        }
        return CONNECTOR_THICKNESS.THIN;
    }

    // If thickness is enabled and not in debug mode, apply the selected thickness level
    if (isThicknessEnabled && thicknessLevel && mode !== 'debug') {
        switch (thicknessLevel) {
            case 'minimal': return CONNECTOR_THICKNESS.MINIMAL;
            case '1x': return CONNECTOR_THICKNESS.THICK_1X;
            case '2x': return CONNECTOR_THICKNESS.THICK_2X;
            case '3x': return CONNECTOR_THICKNESS.THICK_3X;
            case '4x': return CONNECTOR_THICKNESS.THICK_4X;
            case '5x': return CONNECTOR_THICKNESS.THICK_5X;
            default: return CONNECTOR_THICKNESS.MINIMAL;
        }
    }

    // Rule 2.2: Highlighted lines (connected to selected node) are thicker
    if (mode === 'edit' && isConnectedToSelected) {
        return CONNECTOR_THICKNESS.HIGHLIGHT;
    }

    // Default: thin lines
    return CONNECTOR_THICKNESS.THIN;
};

/**
 * Get the appropriate stroke color for a connector line based on its state
 */
export const getConnectorStrokeColor = (state: ConnectorLineState): string => {
    const { mode, isConnectedToSelected, isActiveInDebug, isActivatedThisSession, debugState } = state;

    // Rule 1.3: Edit mode uses neutral color (no gradients)
    if (mode === 'edit') {
        // Rule 2.2: Connected to selected node uses gradient
        if (isConnectedToSelected) {
            return CONNECTOR_COLORS.ACTIVE_GRADIENT;
        }
        return CONNECTOR_COLORS.NEUTRAL;
    }

    // Rule 3.1: Test run mode - all lines gray with flowing animation
    if (mode === 'test-run') {
        return CONNECTOR_COLORS.FLOW_GRAY;
    }

    // Rule 3.2: Debug mode - only active lines get colored gradients
    if (mode === 'debug') {
        // Rule 3.4: Lines that become colored stay colored until cancel/restart
        if (isActivatedThisSession || isActiveInDebug) {
            switch (debugState) {
                case 'active': return CONNECTOR_COLORS.DEBUG_GRADIENT; // Flowing gradient for active
                case 'completed': return '#3b82f6'; // blue
                case 'error': return '#ef4444'; // red
                case 'pending':
                default: return CONNECTOR_COLORS.DEBUG_GRADIENT;
            }
        }
        // Rule 3.3: Inactive lines remain gray
        return CONNECTOR_COLORS.FLOW_GRAY;
    }

    return CONNECTOR_COLORS.NEUTRAL;
};

/**
 * Get the appropriate animation class for a connector line based on its state
 */
export const getConnectorAnimationClass = (state: ConnectorLineState): string => {
    const { mode, isActiveInDebug, isActivatedThisSession } = state;

    // Rule 1.2: No animation in edit mode
    if (mode === 'edit') {
        return '';
    }

    // Rule 3.1: Test run mode - all lines flowing
    if (mode === 'test-run') {
        return 'connector-flowing';
    }

    // Rule 3.2: Debug mode - only active lines flowing
    if (mode === 'debug') {
        // Rule 3.4: Lines that become active stay flowing until cancel/restart
        if (isActivatedThisSession || isActiveInDebug) {
            return 'connector-flowing';
        }
        return '';
    }

    return '';
};

/**
 * Get complete style object for a connector line
 */
export const getConnectorLineStyle = (state: ConnectorLineState) => {
    return {
        strokeWidth: getConnectorStrokeWidth(state),
        stroke: getConnectorStrokeColor(state),
    };
};

/**
 * Check if a connector line should be animated
 */
export const shouldAnimateConnector = (state: ConnectorLineState): boolean => {
    const { mode, isActiveInDebug, isActivatedThisSession } = state;

    // Rule 1.2: No animation in edit mode
    if (mode === 'edit') {
        return false;
    }

    // Rule 3.1: Test run mode - all lines animated
    if (mode === 'test-run') {
        return true;
    }

    // Rule 3.2: Debug mode - only active lines animated
    if (mode === 'debug') {
        return isActivatedThisSession || isActiveInDebug;
    }

    return false;
};

