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

// Mock workflow API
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

describe('useUndoRedo Hook', () => {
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

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('should initialize with empty history', () => {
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

        expect(result.current.canUndo).toBe(false);
        expect(result.current.canRedo).toBe(false);
        expect(result.current.isProcessing).toBe(false);
    });

    it('should record actions and enable undo', async () => {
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

        act(() => {
            result.current.recordAction(action);
        });

        expect(result.current.canUndo).toBe(true);
        expect(result.current.canRedo).toBe(false);
    });

    it('should handle node creation undo/redo', async () => {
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

        // Undo
        await act(async () => {
            await result.current.undo();
        });

        expect(mockSetNodes).toHaveBeenCalled();
        expect(mockWorkflowAPI.deleteNode).toHaveBeenCalledWith('test-workflow', 'node3');

        // Redo
        await act(async () => {
            await result.current.redo();
        });

        expect(mockSetNodes).toHaveBeenCalled();
        expect(mockWorkflowAPI.createNode).toHaveBeenCalled();
    });

    it('should handle node deletion undo/redo with connections', async () => {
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
            connections: mockEdges,
        };

        // Record action
        act(() => {
            result.current.recordAction(action);
        });

        // Undo
        await act(async () => {
            await result.current.undo();
        });

        expect(mockSetNodes).toHaveBeenCalled();
        expect(mockSetEdges).toHaveBeenCalled();
        expect(mockWorkflowAPI.createNode).toHaveBeenCalled();
        expect(mockWorkflowAPI.createConnection).toHaveBeenCalled();
    });

    it('should handle node movement undo/redo', async () => {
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
            type: 'NODE_MOVE',
            nodeId: 'node1',
            oldPosition: { x: 100, y: 100 },
            newPosition: { x: 150, y: 150 },
        };

        // Record action
        act(() => {
            result.current.recordAction(action);
        });

        // Undo
        await act(async () => {
            await result.current.undo();
        });

        expect(mockSetNodes).toHaveBeenCalled();
        expect(mockWorkflowAPI.updateNodePosition).toHaveBeenCalledWith(
            'test-workflow',
            'node1',
            100,
            100
        );
    });

    it('should handle pin creation undo/redo', async () => {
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
            type: 'PIN_CREATE',
            nodeId: 'node1',
            pinType: 'input',
            pin: { id: 'pin1', name: 'New Pin' },
            oldPinMappings: {},
        };

        // Record action
        act(() => {
            result.current.recordAction(action);
        });

        // Undo
        await act(async () => {
            await result.current.undo();
        });

        expect(mockSetNodes).toHaveBeenCalled();
        expect(mockWorkflowAPI.deletePin).toHaveBeenCalled();
    });

    it('should handle pin deletion undo/redo with connections', async () => {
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
            type: 'PIN_DELETE',
            nodeId: 'node1',
            pinType: 'input',
            pin: { id: 'pin1', name: 'Deleted Pin' },
            oldPinMappings: { input: [{ id: 'pin1', name: 'Deleted Pin' }] },
            connections: mockEdges,
        };

        // Record action
        act(() => {
            result.current.recordAction(action);
        });

        // Undo
        await act(async () => {
            await result.current.undo();
        });

        expect(mockSetNodes).toHaveBeenCalled();
        expect(mockSetEdges).toHaveBeenCalled();
        expect(mockWorkflowAPI.createInputPin).toHaveBeenCalled();
        expect(mockWorkflowAPI.createConnection).toHaveBeenCalled();
    });

    it('should handle connection creation undo/redo', async () => {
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
            type: 'CONNECTION_CREATE',
            connection: mockEdges[0],
        };

        // Record action
        act(() => {
            result.current.recordAction(action);
        });

        // Undo
        await act(async () => {
            await result.current.undo();
        });

        expect(mockSetEdges).toHaveBeenCalled();
        expect(mockWorkflowAPI.deleteConnection).toHaveBeenCalled();
    });

    it('should handle connection deletion undo/redo', async () => {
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
            type: 'CONNECTION_DELETE',
            connection: mockEdges[0],
        };

        // Record action
        act(() => {
            result.current.recordAction(action);
        });

        // Undo
        await act(async () => {
            await result.current.undo();
        });

        expect(mockSetEdges).toHaveBeenCalled();
        expect(mockWorkflowAPI.createConnection).toHaveBeenCalled();
    });

    it('should handle node update undo/redo', async () => {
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
            type: 'NODE_UPDATE',
            nodeId: 'node1',
            oldData: { name: 'Old Name' },
            newData: { name: 'New Name' },
        };

        // Record action
        act(() => {
            result.current.recordAction(action);
        });

        // Undo
        await act(async () => {
            await result.current.undo();
        });

        expect(mockSetNodes).toHaveBeenCalled();
        expect(mockWorkflowAPI.updateNode).toHaveBeenCalled();
    });

    it('should clear history', async () => {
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

        // Record an action first
        act(() => {
            result.current.recordAction({
                type: 'NODE_CREATE',
                nodeId: 'node3',
                node: mockNodes[0],
            });
        });

        expect(result.current.canUndo).toBe(true);

        // Clear history
        await act(async () => {
            await result.current.clearHistory();
        });

        expect(result.current.canUndo).toBe(false);
        expect(result.current.canRedo).toBe(false);
    });

    it('should prevent undo/redo during processing', async () => {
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

        // Record an action
        act(() => {
            result.current.recordAction({
                type: 'NODE_CREATE',
                nodeId: 'node3',
                node: mockNodes[0],
            });
        });

        // Start undo operation
        const undoPromise = act(async () => {
            await result.current.undo();
        });

        // Try to undo again while processing
        await act(async () => {
            await result.current.undo();
        });

        // Wait for first undo to complete
        await undoPromise;

        expect(result.current.isProcessing).toBe(false);
    });

    it('should handle multiple sequential actions', async () => {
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

        // Record multiple actions
        act(() => {
            result.current.recordAction({
                type: 'NODE_CREATE',
                nodeId: 'node3',
                node: mockNodes[0],
            });
        });

        act(() => {
            result.current.recordAction({
                type: 'NODE_MOVE',
                nodeId: 'node1',
                oldPosition: { x: 100, y: 100 },
                newPosition: { x: 150, y: 150 },
            });
        });

        act(() => {
            result.current.recordAction({
                type: 'CONNECTION_CREATE',
                connection: mockEdges[0],
            });
        });

        expect(result.current.canUndo).toBe(true);
        expect(result.current.canRedo).toBe(false);

        // Undo all actions
        await act(async () => {
            await result.current.undo();
        });

        await act(async () => {
            await result.current.undo();
        });

        await act(async () => {
            await result.current.undo();
        });

        expect(result.current.canUndo).toBe(false);
        expect(result.current.canRedo).toBe(true);

        // Redo all actions
        await act(async () => {
            await result.current.redo();
        });

        await act(async () => {
            await result.current.redo();
        });

        await act(async () => {
            await result.current.redo();
        });

        expect(result.current.canUndo).toBe(true);
        expect(result.current.canRedo).toBe(false);
    });
});
