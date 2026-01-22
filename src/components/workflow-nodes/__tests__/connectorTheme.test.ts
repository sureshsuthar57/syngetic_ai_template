/**
 * Unit tests for connector line theme utilities
 */

import {
    getConnectorStrokeWidth,
    getConnectorStrokeColor,
    getConnectorAnimationClass,
    shouldAnimateConnector,
    CONNECTOR_THICKNESS,
    CONNECTOR_COLORS,
    type ConnectorLineState,
    type EditorMode
} from '../connectorTheme';

describe('Connector Theme Utilities', () => {
    describe('getConnectorStrokeWidth', () => {
        it('should return thin width for edit mode', () => {
            const state: ConnectorLineState = {
                mode: 'edit',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(getConnectorStrokeWidth(state)).toBe(0.5);
        });

        it('should return highlight width for selected node in edit mode', () => {
            const state: ConnectorLineState = {
                mode: 'edit',
                isConnectedToSelected: true,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(getConnectorStrokeWidth(state)).toBe(CONNECTOR_THICKNESS.HIGHLIGHT);
        });

        it('should return appropriate width for active debug state', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: true,
                isActivatedThisSession: false,
                debugState: 'active'
            };
            expect(getConnectorStrokeWidth(state)).toBe(3);
        });

        it('should return thin width for pending debug state', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false,
                debugState: 'pending'
            };
            expect(getConnectorStrokeWidth(state)).toBe(CONNECTOR_THICKNESS.THIN);
        });
    });

    describe('getConnectorStrokeColor', () => {
        it('should return neutral color for edit mode', () => {
            const state: ConnectorLineState = {
                mode: 'edit',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(getConnectorStrokeColor(state)).toBe('#8290ED');
        });

        it('should return gradient for selected node in edit mode', () => {
            const state: ConnectorLineState = {
                mode: 'edit',
                isConnectedToSelected: true,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(getConnectorStrokeColor(state)).toBe(CONNECTOR_COLORS.ACTIVE_GRADIENT);
        });

        it('should return flow gray for test-run mode', () => {
            const state: ConnectorLineState = {
                mode: 'test-run',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(getConnectorStrokeColor(state)).toBe(CONNECTOR_COLORS.FLOW_GRAY);
        });

        it('should return green for active debug state', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: true,
                isActivatedThisSession: false,
                debugState: 'active'
            };
            expect(getConnectorStrokeColor(state)).toBe('#10b981');
        });

        it('should return blue for completed debug state', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: true,
                isActivatedThisSession: false,
                debugState: 'completed'
            };
            expect(getConnectorStrokeColor(state)).toBe('#3b82f6');
        });

        it('should return red for error debug state', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: true,
                isActivatedThisSession: false,
                debugState: 'error'
            };
            expect(getConnectorStrokeColor(state)).toBe('#ef4444');
        });

        it('should return flow gray for inactive debug lines', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false,
                debugState: 'pending'
            };
            expect(getConnectorStrokeColor(state)).toBe(CONNECTOR_COLORS.FLOW_GRAY);
        });

        it('should return gradient for activated session connectors', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: true,
                debugState: 'pending'
            };
            expect(getConnectorStrokeColor(state)).toBe(CONNECTOR_COLORS.ACTIVE_GRADIENT);
        });
    });

    describe('getConnectorAnimationClass', () => {
        it('should return empty string for edit mode', () => {
            const state: ConnectorLineState = {
                mode: 'edit',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(getConnectorAnimationClass(state)).toBe('');
        });

        it('should return flowing class for test-run mode', () => {
            const state: ConnectorLineState = {
                mode: 'test-run',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(getConnectorAnimationClass(state)).toBe('connector-flowing');
        });

        it('should return flowing class for active debug lines', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: true,
                isActivatedThisSession: false
            };
            expect(getConnectorAnimationClass(state)).toBe('connector-flowing');
        });

        it('should return flowing class for activated session connectors', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: true
            };
            expect(getConnectorAnimationClass(state)).toBe('connector-flowing');
        });

        it('should return empty string for inactive debug lines', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(getConnectorAnimationClass(state)).toBe('');
        });
    });

    describe('shouldAnimateConnector', () => {
        it('should return false for edit mode', () => {
            const state: ConnectorLineState = {
                mode: 'edit',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(shouldAnimateConnector(state)).toBe(false);
        });

        it('should return true for test-run mode', () => {
            const state: ConnectorLineState = {
                mode: 'test-run',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(shouldAnimateConnector(state)).toBe(true);
        });

        it('should return true for active debug lines', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: true,
                isActivatedThisSession: false
            };
            expect(shouldAnimateConnector(state)).toBe(true);
        });

        it('should return true for activated session connectors', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: true
            };
            expect(shouldAnimateConnector(state)).toBe(true);
        });

        it('should return false for inactive debug lines', () => {
            const state: ConnectorLineState = {
                mode: 'debug',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            };
            expect(shouldAnimateConnector(state)).toBe(false);
        });
    });
});

