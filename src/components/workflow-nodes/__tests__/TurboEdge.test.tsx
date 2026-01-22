/**
 * Integration tests for TurboEdge component
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import TurboEdge from '../TurboEdge';

// Mock the connector theme utilities
jest.mock('../connectorTheme', () => ({
    getConnectorLineStyle: jest.fn(() => ({
        strokeWidth: 2,
        stroke: '#c7c7c7'
    })),
    getConnectorAnimationClass: jest.fn(() => ''),
    shouldAnimateConnector: jest.fn(() => false),
    CONNECTOR_THICKNESS: {
        THIN: 1.5,
        HIGHLIGHT: 2.5
    },
    CONNECTOR_COLORS: {
        NEUTRAL: '#c7c7c7',
        FLOW_GRAY: '#b5b5b5',
        ACTIVE_GRADIENT: 'url(#edge-gradient)'
    }
}));

// Mock the CSS import
jest.mock('../connectorAnimations.css', () => ({}));

describe('TurboEdge Component', () => {
    const defaultProps = {
        id: 'test-edge',
        sourceX: 0,
        sourceY: 0,
        targetX: 100,
        targetY: 100,
        sourcePosition: 'right',
        targetPosition: 'left'
    };

    it('should render with default props', () => {
        render(<TurboEdge {...defaultProps} />);

        // The component should render without errors
        expect(document.querySelector('svg')).toBeInTheDocument();
    });

    it('should pass correct props to connector theme utilities', () => {
        const { getConnectorLineStyle, getConnectorAnimationClass, shouldAnimateConnector } = require('../connectorTheme');

        render(
            <TurboEdge
                {...defaultProps}
                editorMode="edit"
                isConnectedToSelected={true}
                isActiveInDebug={false}
                isActivatedThisSession={false}
                debugState="pending"
            />
        );

        // Verify that the theme utilities were called with correct state
        expect(getConnectorLineStyle).toHaveBeenCalledWith({
            mode: 'edit',
            isConnectedToSelected: true,
            isActiveInDebug: false,
            isActivatedThisSession: false,
            debugState: 'pending'
        });

        expect(getConnectorAnimationClass).toHaveBeenCalledWith({
            mode: 'edit',
            isConnectedToSelected: true,
            isActiveInDebug: false,
            isActivatedThisSession: false,
            debugState: 'pending'
        });

        expect(shouldAnimateConnector).toHaveBeenCalledWith({
            mode: 'edit',
            isConnectedToSelected: true,
            isActiveInDebug: false,
            isActivatedThisSession: false,
            debugState: 'pending'
        });
    });

    it('should handle debug mode correctly', () => {
        const { getConnectorLineStyle } = require('../connectorTheme');

        render(
            <TurboEdge
                {...defaultProps}
                editorMode="debug"
                isConnectedToSelected={false}
                isActiveInDebug={true}
                isActivatedThisSession={false}
                debugState="active"
            />
        );

        expect(getConnectorLineStyle).toHaveBeenCalledWith({
            mode: 'debug',
            isConnectedToSelected: false,
            isActiveInDebug: true,
            isActivatedThisSession: false,
            debugState: 'active'
        });
    });

    it('should handle test-run mode correctly', () => {
        const { getConnectorLineStyle } = require('../connectorTheme');

        render(
            <TurboEdge
                {...defaultProps}
                editorMode="test-run"
                isConnectedToSelected={false}
                isActiveInDebug={false}
                isActivatedThisSession={false}
            />
        );

        expect(getConnectorLineStyle).toHaveBeenCalledWith({
            mode: 'test-run',
            isConnectedToSelected: false,
            isActiveInDebug: false,
            isActivatedThisSession: false,
            debugState: undefined
        });
    });

    it('should handle edge hover events', () => {
        const onEdgeHover = jest.fn();
        const onEdgeLeave = jest.fn();

        render(
            <TurboEdge
                {...defaultProps}
                onEdgeHover={onEdgeHover}
                onEdgeLeave={onEdgeLeave}
            />
        );

        // Find the BaseEdge element and simulate mouse events
        const baseEdge = document.querySelector('path');
        expect(baseEdge).toBeInTheDocument();

        // Simulate mouse enter
        const mouseEnterEvent = new MouseEvent('mouseenter', {
            clientX: 50,
            clientY: 50
        });
        baseEdge?.dispatchEvent(mouseEnterEvent);

        expect(onEdgeHover).toHaveBeenCalledWith('test-edge', { x: 50, y: 50 });

        // Simulate mouse leave
        const mouseLeaveEvent = new MouseEvent('mouseleave');
        baseEdge?.dispatchEvent(mouseLeaveEvent);

        expect(onEdgeLeave).toHaveBeenCalled();
    });

    it('should render gradient definitions', () => {
        render(<TurboEdge {...defaultProps} />);

        // Check that gradient definitions are rendered
        const gradient = document.querySelector('#edge-gradient');
        expect(gradient).toBeInTheDocument();

        const marker = document.querySelector('#turbo-marker');
        expect(marker).toBeInTheDocument();
    });
});



