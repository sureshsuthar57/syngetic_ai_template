// Test setup for undo/redo functionality
import '@testing-library/jest-dom';

// Mock localStorage
const mockLocalStorage = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
    length: 0,
    key: jest.fn(),
};

Object.defineProperty(window, 'localStorage', {
    value: mockLocalStorage,
    writable: true,
});

// Mock performance API
Object.defineProperty(window, 'performance', {
    value: {
        now: jest.fn(() => Date.now()),
    },
    writable: true,
});

// Mock console methods to reduce noise in tests
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
    console.error = jest.fn();
    console.warn = jest.fn();
});

afterAll(() => {
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
});

// Global test utilities
export const createMockNode = (id: string, position = { x: 100, y: 100 }) => ({
    id,
    type: 'workflowNode',
    position,
    data: { name: `Test Node ${id}` },
});

export const createMockEdge = (id: string, source: string, target: string) => ({
    id,
    source,
    target,
    sourceHandle: 'output1',
    targetHandle: 'input1',
});

export const createMockAction = (type: string, nodeId: string, node: any) => ({
    type,
    nodeId,
    node,
});

export const createMockWorkflowAPI = () => ({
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
    saveUndoRedoHistory: jest.fn(),
    loadUndoRedoHistory: jest.fn(),
    clearUndoRedoHistory: jest.fn(),
});

// Test data generators
export const generateMockNodes = (count: number) => {
    return Array.from({ length: count }, (_, i) =>
        createMockNode(`node${i + 1}`, { x: i * 100, y: i * 100 })
    );
};

export const generateMockActions = (count: number) => {
    return Array.from({ length: count }, (_, i) =>
        createMockAction('NODE_MOVE', `node${i + 1}`, createMockNode(`node${i + 1}`))
    );
};

// Performance testing utilities
export const measurePerformance = async (fn: () => Promise<void> | void) => {
    const start = performance.now();
    await fn();
    const end = performance.now();
    return end - start;
};

// Error simulation utilities
export const simulateAPIError = (api: any, method: string, error: Error) => {
    api[method].mockRejectedValue(error);
};

export const simulateNetworkTimeout = (api: any, method: string) => {
    api[method].mockImplementation(
        () => new Promise((_, reject) => setTimeout(() => reject(new Error('Network timeout')), 100))
    );
};

export const simulateQuotaExceeded = () => {
    const error = new Error('QuotaExceededError');
    error.name = 'QuotaExceededError';
    mockLocalStorage.setItem.mockImplementation(() => {
        throw error;
    });
};

// Cleanup utilities
export const cleanupMocks = () => {
    jest.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue(null);
    mockLocalStorage.setItem.mockImplementation(() => { });
    mockLocalStorage.removeItem.mockImplementation(() => { });
};

// Test scenarios
export const testScenarios = {
    nodeCreation: {
        create: () => ({
            type: 'NODE_CREATE',
            nodeId: 'new-node',
            node: createMockNode('new-node'),
        }),
        undo: (api: any) => api.deleteNode,
        redo: (api: any) => api.createNode,
    },
    nodeDeletion: {
        create: () => ({
            type: 'NODE_DELETE',
            nodeId: 'deleted-node',
            node: createMockNode('deleted-node'),
            connections: [],
        }),
        undo: (api: any) => api.createNode,
        redo: (api: any) => api.deleteNode,
    },
    nodeMovement: {
        create: () => ({
            type: 'NODE_MOVE',
            nodeId: 'moved-node',
            oldPosition: { x: 100, y: 100 },
            newPosition: { x: 200, y: 200 },
        }),
        undo: (api: any) => api.updateNodePosition,
        redo: (api: any) => api.updateNodePosition,
    },
    pinCreation: {
        create: () => ({
            type: 'PIN_CREATE',
            nodeId: 'node-with-pin',
            pinType: 'input',
            pin: { id: 'new-pin', name: 'New Pin' },
            oldPinMappings: {},
        }),
        undo: (api: any) => api.deletePin,
        redo: (api: any) => api.createInputPin,
    },
    pinDeletion: {
        create: () => ({
            type: 'PIN_DELETE',
            nodeId: 'node-without-pin',
            pinType: 'input',
            pin: { id: 'deleted-pin', name: 'Deleted Pin' },
            oldPinMappings: { input: [{ id: 'deleted-pin', name: 'Deleted Pin' }] },
            connections: [],
        }),
        undo: (api: any) => api.createInputPin,
        redo: (api: any) => api.deletePin,
    },
    connectionCreation: {
        create: () => ({
            type: 'CONNECTION_CREATE',
            connection: createMockEdge('new-edge', 'node1', 'node2'),
        }),
        undo: (api: any) => api.deleteConnection,
        redo: (api: any) => api.createConnection,
    },
    connectionDeletion: {
        create: () => ({
            type: 'CONNECTION_DELETE',
            connection: createMockEdge('deleted-edge', 'node1', 'node2'),
        }),
        undo: (api: any) => api.createConnection,
        redo: (api: any) => api.deleteConnection,
    },
    nodeUpdate: {
        create: () => ({
            type: 'NODE_UPDATE',
            nodeId: 'updated-node',
            oldData: { name: 'Old Name' },
            newData: { name: 'New Name' },
        }),
        undo: (api: any) => api.updateNode,
        redo: (api: any) => api.updateNode,
    },
};
