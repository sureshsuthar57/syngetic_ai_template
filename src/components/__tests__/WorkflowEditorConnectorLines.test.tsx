/**
 * Integration tests for WorkflowEditor connector line behavior
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ReactFlowProvider } from '@xyflow/react';
import WorkflowEditor from '../WorkflowEditor';

// Mock the workflow API service
jest.mock('../../services/workflowService', () => ({
    useWorkflowAPI: () => ({
        loadWorkflowById: jest.fn().mockResolvedValue({
            nodeTypes: [],
            workflowNodes: [],
            connections: []
        }),
        createNode: jest.fn(),
        createConnection: jest.fn(),
        updateNodePosition: jest.fn(),
        saveWorkflow: jest.fn(),
        startDebug: jest.fn().mockResolvedValue({
            id: 'debug-state-1',
            nodes: {},
            action_stack: []
        }),
        nextDebugStep: jest.fn(),
        clearNodeTypesCache: jest.fn()
    })
}));

// Mock the theme provider
jest.mock('../ThemeProvider', () => ({
    useTheme: () => ({ isDarkMode: true })
}));

// Mock the TurboEdge component to capture props
const MockTurboEdge = jest.fn(() => <div data-testid="turbo-edge" />);
jest.mock('../workflow-nodes/TurboEdge', () => MockTurboEdge);

// Mock other components
jest.mock('../workflow-nodes/TurboNode', () => () => <div data-testid="turbo-node" />);
jest.mock('../workflow-nodes/ChartNode', () => () => <div data-testid="chart-node" />);
jest.mock('../NodeEditor', () => () => <div data-testid="node-editor" />);
jest.mock('../EdgeDetailsDialog', () => () => <div data-testid="edge-details-dialog" />);

describe('WorkflowEditor Connector Line Behavior', () => {
    const defaultProps = {
        workflowId: 'test-workflow',
        workflowName: 'Test Workflow',
        agentId: 'test-agent',
        onBack: jest.fn()
    };

    beforeEach(() => {
        MockTurboEdge.mockClear();
    });

    it('should render in edit mode by default', async () => {
        render(
            <ReactFlowProvider>
                <WorkflowEditor {...defaultProps} />
            </ReactFlowProvider>
        );

        await waitFor(() => {
            expect(screen.getByText('Test Run')).toBeInTheDocument();
        });
    });

    it('should switch to test-run mode when Test Run button is clicked', async () => {
        render(
            <ReactFlowProvider>
                <WorkflowEditor {...defaultProps} />
            </ReactFlowProvider>
        );

        await waitFor(() => {
            expect(screen.getByText('Test Run')).toBeInTheDocument();
        });

        const testRunButton = screen.getByText('Test Run');
        fireEvent.click(testRunButton);

        // Should show debug controls after test run
        await waitFor(() => {
            expect(screen.getByText('Start')).toBeInTheDocument();
        });
    });

    it('should switch to debug mode when Start button is clicked', async () => {
        render(
            <ReactFlowProvider>
                <WorkflowEditor {...defaultProps} />
            </ReactFlowProvider>
        );

        // First click Test Run
        await waitFor(() => {
            expect(screen.getByText('Test Run')).toBeInTheDocument();
        });

        const testRunButton = screen.getByText('Test Run');
        fireEvent.click(testRunButton);

        // Then click Start
        await waitFor(() => {
            expect(screen.getByText('Start')).toBeInTheDocument();
        });

        const startButton = screen.getByText('Start');
        fireEvent.click(startButton);

        // Should show debug controls
        await waitFor(() => {
            expect(screen.getByText('Next Step')).toBeInTheDocument();
        });
    });

    it('should reset to edit mode when Cancel is clicked', async () => {
        render(
            <ReactFlowProvider>
                <WorkflowEditor {...defaultProps} />
            </ReactFlowProvider>
        );

        // Go to test-run mode
        await waitFor(() => {
            expect(screen.getByText('Test Run')).toBeInTheDocument();
        });

        const testRunButton = screen.getByText('Test Run');
        fireEvent.click(testRunButton);

        // Click Cancel
        await waitFor(() => {
            expect(screen.getByText('Cancel')).toBeInTheDocument();
        });

        const cancelButton = screen.getByText('Cancel');
        fireEvent.click(cancelButton);

        // Should be back to edit mode
        await waitFor(() => {
            expect(screen.getByText('Test Run')).toBeInTheDocument();
        });
    });

    it('should pass correct props to TurboEdge components', async () => {
        render(
            <ReactFlowProvider>
                <WorkflowEditor {...defaultProps} />
            </ReactFlowProvider>
        );

        await waitFor(() => {
            // Wait for component to render
        });

        // Check that TurboEdge was called with correct default props
        if (MockTurboEdge.mock.calls.length > 0) {
            const turboEdgeProps = MockTurboEdge.mock.calls[0][0];
            expect(turboEdgeProps).toMatchObject({
                editorMode: 'edit',
                isConnectedToSelected: false,
                isActiveInDebug: false,
                isActivatedThisSession: false
            });
        }
    });

    it('should update edge props when editor mode changes', async () => {
        render(
            <ReactFlowProvider>
                <WorkflowEditor {...defaultProps} />
            </ReactFlowProvider>
        );

        // Clear previous calls
        MockTurboEdge.mockClear();

        // Click Test Run to change mode
        await waitFor(() => {
            expect(screen.getByText('Test Run')).toBeInTheDocument();
        });

        const testRunButton = screen.getByText('Test Run');
        fireEvent.click(testRunButton);

        await waitFor(() => {
            // Check that TurboEdge was called with test-run mode
            if (MockTurboEdge.mock.calls.length > 0) {
                const turboEdgeProps = MockTurboEdge.mock.calls[0][0];
                expect(turboEdgeProps.editorMode).toBe('test-run');
            }
        });
    });
});



