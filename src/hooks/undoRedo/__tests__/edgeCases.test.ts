import { renderHook, act } from '@testing-library/react';
import { useUndoRedo } from '../useUndoRedo';
import { ActionType } from '../types';
import { Node, Edge } from '@xyflow/react';

// Mock the configuration
jest.mock('@/config/undoRedoConfig', () => ({
    getUndoRedoProvider: () => 'localStorage',
    getMaxHistorySize: () => 1000,
    getDebounceTime: () => 300,
    isUndoRedoEnabled: () => true,
}));

// Mock the provider factory
jest.mock('../ProviderFactory', () => ({
    ProviderFactory: {
        createProvider: jest.fn(() => ({
            loadHistory: jest.fn().mockResolvedValue({ past: [], future: [] }),
            saveHistory: jest.fn().mockResolvedValue(undefined),
            clearHistory: jest.fn().mockResolvedValue(undefined),
        })),
    },
}));

describe('Undo/Redo Edge Cases', () => {
    const mockNodes: Node[] = [
        {
            id: 'node1',
            type: 'workflowNode',
            position: { x: 100, y: 100 },
            data: { name: 'Test Node 1' },
        },
        {
            id: 'node2',
            type: 'workflowNode',
            position: { x: 200, y: 200 },
            data: { name: 'Test Node 2' },
        },
    ];

    const mockEdges: Edge[] = [
        {
            id: 'edge1',
            source: 'node1',
            target: 'node2',
            sourceHandle: 'output1',
            targetHandle: 'input1',
        },
    ];

    const mockSetNodes = jest.fn();
    const mockSetEdges = jest.fn();
    const mockWorkflowAPI = {
        createNode: jest.fn(),
        deleteNode: jest.fn(),
        updateNodePosition: jest.fn(),
        createInputPin: jest.fn(),
        createOutputPin: jest.fn(),
        createNextPin: jest.fn(),
        deletePin: jest.fn(),
        createConnection: jest.fn(),
        deleteConnection: jest.fn(),
        updateNode: jest.fn(),
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('Node Deletion with Missing Connections', () => {
        it('should handle undo when source node no longer exists', async () => {
            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: [mockNodes[1]], // Only node2 exists
                    setNodes: mockSetNodes,
                    edges: [],
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            const action: ActionType = {
                type: 'NODE_DELETE',
                nodeId: 'node1',
                node: mockNodes[0],
                connections: mockEdges, // Connection to non-existent node2
            };

            // Record action
            act(() => {
                result.current.recordAction(action);
            });

            // Undo should handle missing target node gracefully
            await act(async () => {
                await result.current.undo();
            });

            // Should not try to restore connections to non-existent nodes
            expect(mockSetEdges).not.toHaveBeenCalled();
            expect(mockWorkflowAPI.createConnection).not.toHaveBeenCalled();
        });

        it('should handle undo when target node no longer exists', async () => {
            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: [mockNodes[0]], // Only node1 exists
                    setNodes: mockSetNodes,
                    edges: [],
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            const action: ActionType = {
                type: 'NODE_DELETE',
                nodeId: 'node2',
                node: mockNodes[1],
                connections: mockEdges, // Connection from non-existent node1
            };

            // Record action
            act(() => {
                result.current.recordAction(action);
            });

            // Undo should handle missing source node gracefully
            await act(async () => {
                await result.current.undo();
            });

            // Should not try to restore connections from non-existent nodes
            expect(mockSetEdges).not.toHaveBeenCalled();
            expect(mockWorkflowAPI.createConnection).not.toHaveBeenCalled();
        });
    });

    describe('API Failures During Undo/Redo', () => {
        it('should handle API failure during node creation undo', async () => {
            mockWorkflowAPI.deleteNode.mockRejectedValue(new Error('API Error'));

            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: mockNodes,
                    setNodes: mockSetNodes,
                    edges: mockEdges,
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            const action: ActionType = {
                type: 'NODE_CREATE',
                nodeId: 'node3',
                node: {
                    id: 'node3',
                    type: 'workflowNode',
                    position: { x: 300, y: 300 },
                    data: { name: 'Test Node 3' },
                },
            };

            // Record action
            act(() => {
                result.current.recordAction(action);
            });

            // Undo should handle API failure gracefully
            await act(async () => {
                await result.current.undo();
            });

            // Should still update local state even if API fails
            expect(mockSetNodes).toHaveBeenCalled();
            expect(mockWorkflowAPI.deleteNode).toHaveBeenCalled();
        });

        it('should handle API failure during node deletion redo', async () => {
            mockWorkflowAPI.createNode.mockRejectedValue(new Error('API Error'));

            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: mockNodes,
                    setNodes: mockSetNodes,
                    edges: mockEdges,
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            const action: ActionType = {
                type: 'NODE_DELETE',
                nodeId: 'node1',
                node: mockNodes[0],
                connections: [],
            };

            // Record action
            act(() => {
                result.current.recordAction(action);
            });

            // Undo first
            await act(async () => {
                await result.current.undo();
            });

            // Redo should handle API failure gracefully
            await act(async () => {
                await result.current.redo();
            });

            // Should still update local state even if API fails
            expect(mockSetNodes).toHaveBeenCalled();
            expect(mockWorkflowAPI.createNode).toHaveBeenCalled();
        });
    });

    describe('Race Conditions', () => {
        it('should prevent multiple undo operations simultaneously', async () => {
            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: mockNodes,
                    setNodes: mockSetNodes,
                    edges: mockEdges,
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            const action: ActionType = {
                type: 'NODE_CREATE',
                nodeId: 'node3',
                node: mockNodes[0],
            };

            // Record action
            act(() => {
                result.current.recordAction(action);
            });

            // Start multiple undo operations
            const undoPromise1 = act(async () => {
                await result.current.undo();
            });

            const undoPromise2 = act(async () => {
                await result.current.undo();
            });

            // Wait for both to complete
            await Promise.all([undoPromise1, undoPromise2]);

            // Only one undo should have been processed
            expect(mockSetNodes).toHaveBeenCalledTimes(1);
            expect(mockWorkflowAPI.deleteNode).toHaveBeenCalledTimes(1);
        });

        it('should prevent undo during redo operation', async () => {
            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: mockNodes,
                    setNodes: mockSetNodes,
                    edges: mockEdges,
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            const action: ActionType = {
                type: 'NODE_CREATE',
                nodeId: 'node3',
                node: mockNodes[0],
            };

            // Record action
            act(() => {
                result.current.recordAction(action);
            });

            // Undo first
            await act(async () => {
                await result.current.undo();
            });

            // Start redo and try to undo simultaneously
            const redoPromise = act(async () => {
                await result.current.redo();
            });

            const undoPromise = act(async () => {
                await result.current.undo();
            });

            // Wait for both to complete
            await Promise.all([redoPromise, undoPromise]);

            // Both operations should complete without errors
            expect(mockSetNodes).toHaveBeenCalled();
        });
    });

    describe('Large History Management', () => {
        it('should handle 1000+ actions without performance issues', async () => {
            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: mockNodes,
                    setNodes: mockSetNodes,
                    edges: mockEdges,
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            const startTime = performance.now();

            // Record 1000 actions
            for (let i = 0; i < 1000; i++) {
                act(() => {
                    result.current.recordAction({
                        type: 'NODE_MOVE',
                        nodeId: 'node1',
                        oldPosition: { x: i, y: i },
                        newPosition: { x: i + 1, y: i + 1 },
                    });
                });
            }

            const endTime = performance.now();
            const duration = endTime - startTime;

            // Should complete within reasonable time (less than 1 second)
            expect(duration).toBeLessThan(1000);
            expect(result.current.canUndo).toBe(true);
        });

        it('should handle rapid sequential actions', async () => {
            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: mockNodes,
                    setNodes: mockSetNodes,
                    edges: mockEdges,
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            // Record 100 actions rapidly
            for (let i = 0; i < 100; i++) {
                act(() => {
                    result.current.recordAction({
                        type: 'NODE_MOVE',
                        nodeId: 'node1',
                        oldPosition: { x: i, y: i },
                        newPosition: { x: i + 1, y: i + 1 },
                    });
                });
            }

            expect(result.current.canUndo).toBe(true);
            expect(result.current.canRedo).toBe(false);
        });
    });

    describe('Invalid Data Handling', () => {
        it('should handle actions with invalid node data', async () => {
            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: mockNodes,
                    setNodes: mockSetNodes,
                    edges: mockEdges,
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            const invalidAction: ActionType = {
                type: 'NODE_CREATE',
                nodeId: 'invalid-node',
                node: null as any, // Invalid node data
            };

            // Should not throw error
            act(() => {
                result.current.recordAction(invalidAction);
            });

            expect(result.current.canUndo).toBe(true);
        });

        it('should handle actions with missing required fields', async () => {
            const { result } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: mockNodes,
                    setNodes: mockSetNodes,
                    edges: mockEdges,
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            const incompleteAction = {
                type: 'NODE_CREATE',
                // Missing nodeId and node
            } as any;

            // Should not throw error
            act(() => {
                result.current.recordAction(incompleteAction);
            });

            expect(result.current.canUndo).toBe(true);
        });
    });

    describe('Provider Switching', () => {
        it('should handle provider switching without data loss', async () => {
            const { result, rerender } = renderHook(
                ({ providerType }) =>
                    useUndoRedo({
                        workflowId: 'test-workflow',
                        nodes: mockNodes,
                        setNodes: mockSetNodes,
                        edges: mockEdges,
                        setEdges: mockSetEdges,
                        workflowAPI: mockWorkflowAPI,
                        providerType,
                    }),
                { initialProps: { providerType: 'localStorage' as const } }
            );

            // Record an action with localStorage provider
            act(() => {
                result.current.recordAction({
                    type: 'NODE_CREATE',
                    nodeId: 'node3',
                    node: mockNodes[0],
                });
            });

            expect(result.current.canUndo).toBe(true);

            // Switch to API provider
            rerender({ providerType: 'api' as const });

            // Should still have the action available
            expect(result.current.canUndo).toBe(true);
        });
    });

    describe('Memory Management', () => {
        it('should not leak memory with large histories', async () => {
            const { result, unmount } = renderHook(() =>
                useUndoRedo({
                    workflowId: 'test-workflow',
                    nodes: mockNodes,
                    setNodes: mockSetNodes,
                    edges: mockEdges,
                    setEdges: mockSetEdges,
                    workflowAPI: mockWorkflowAPI,
                })
            );

            // Record many actions
            for (let i = 0; i < 500; i++) {
                act(() => {
                    result.current.recordAction({
                        type: 'NODE_MOVE',
                        nodeId: 'node1',
                        oldPosition: { x: i, y: i },
                        newPosition: { x: i + 1, y: i + 1 },
                    });
                });
            }

            // Unmount component
            unmount();

            // Should not throw errors during cleanup
            expect(() => unmount()).not.toThrow();
        });
    });
});
