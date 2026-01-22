import { LocalStorageProvider } from '../LocalStorageProvider';
import { ActionType } from '../types';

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
});

describe('LocalStorageProvider', () => {
    let provider: LocalStorageProvider;
    const workflowId = 'test-workflow';
    const mockAction: ActionType = {
        type: 'NODE_CREATE',
        nodeId: 'node1',
        node: {
            id: 'node1',
            type: 'workflowNode',
            position: { x: 100, y: 100 },
            data: { name: 'Test Node' },
        },
    };

    beforeEach(() => {
        provider = LocalStorageProvider();
        jest.clearAllMocks();
    });

    describe('saveHistory', () => {
        it('should save history to localStorage', async () => {
            const history = {
                past: [mockAction],
                future: [],
            };

            await provider.saveHistory(workflowId, history);

            expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
                `workflow_undo_redo_history_${workflowId}`,
                JSON.stringify(history)
            );
        });

        it('should handle quota exceeded error with LRU eviction', async () => {
            // Mock quota exceeded error
            mockLocalStorage.setItem.mockImplementation(() => {
                const error = new Error('QuotaExceededError');
                error.name = 'QuotaExceededError';
                throw error;
            });

            // Mock existing history with many entries
            const largeHistory = {
                past: Array(1000).fill(mockAction),
                future: [],
            };

            mockLocalStorage.getItem.mockReturnValue(JSON.stringify(largeHistory));

            const history = {
                past: [mockAction],
                future: [],
            };

            // Should not throw error
            await expect(provider.saveHistory(workflowId, history)).resolves.not.toThrow();

            // Should have attempted to save
            expect(mockLocalStorage.setItem).toHaveBeenCalled();
        });

        it('should sanitize sensitive data before saving', async () => {
            const sensitiveAction: ActionType = {
                type: 'NODE_UPDATE',
                nodeId: 'node1',
                oldData: {
                    name: 'Test',
                    password: 'secret123',
                    apiKey: 'key123',
                    token: 'token123'
                },
                newData: {
                    name: 'Updated',
                    password: 'secret456',
                    apiKey: 'key456',
                    token: 'token456'
                },
            };

            const history = {
                past: [sensitiveAction],
                future: [],
            };

            await provider.saveHistory(workflowId, history);

            const savedData = JSON.parse(mockLocalStorage.setItem.mock.calls[0][1]);
            const savedAction = savedData.past[0];

            // Sensitive fields should be removed
            expect(savedAction.oldData.password).toBeUndefined();
            expect(savedAction.oldData.apiKey).toBeUndefined();
            expect(savedAction.oldData.token).toBeUndefined();
            expect(savedAction.newData.password).toBeUndefined();
            expect(savedAction.newData.apiKey).toBeUndefined();
            expect(savedAction.newData.token).toBeUndefined();

            // Non-sensitive fields should remain
            expect(savedAction.oldData.name).toBe('Test');
            expect(savedAction.newData.name).toBe('Updated');
        });

        it('should enforce maximum history size', async () => {
            const largeHistory = {
                past: Array(1500).fill(mockAction), // Exceeds max size of 1000
                future: [],
            };

            await provider.saveHistory(workflowId, largeHistory);

            const savedData = JSON.parse(mockLocalStorage.setItem.mock.calls[0][1]);
            expect(savedData.past.length).toBeLessThanOrEqual(1000);
        });
    });

    describe('loadHistory', () => {
        it('should load history from localStorage', async () => {
            const history = {
                past: [mockAction],
                future: [],
            };

            mockLocalStorage.getItem.mockReturnValue(JSON.stringify(history));

            const result = await provider.loadHistory(workflowId);

            expect(mockLocalStorage.getItem).toHaveBeenCalledWith(
                `workflow_undo_redo_history_${workflowId}`
            );
            expect(result).toEqual(history);
        });

        it('should return empty history if no data exists', async () => {
            mockLocalStorage.getItem.mockReturnValue(null);

            const result = await provider.loadHistory(workflowId);

            expect(result).toEqual({ past: [], future: [] });
        });

        it('should handle corrupted data gracefully', async () => {
            mockLocalStorage.getItem.mockReturnValue('invalid json');

            const result = await provider.loadHistory(workflowId);

            expect(result).toEqual({ past: [], future: [] });
        });

        it('should handle empty string data', async () => {
            mockLocalStorage.getItem.mockReturnValue('');

            const result = await provider.loadHistory(workflowId);

            expect(result).toEqual({ past: [], future: [] });
        });
    });

    describe('clearHistory', () => {
        it('should remove history from localStorage', async () => {
            await provider.clearHistory(workflowId);

            expect(mockLocalStorage.removeItem).toHaveBeenCalledWith(
                `workflow_undo_redo_history_${workflowId}`
            );
        });

        it('should handle removeItem errors gracefully', async () => {
            mockLocalStorage.removeItem.mockImplementation(() => {
                throw new Error('Remove failed');
            });

            // Should not throw error
            await expect(provider.clearHistory(workflowId)).resolves.not.toThrow();
        });
    });

    describe('error handling', () => {
        it('should handle localStorage not available', async () => {
            // Mock localStorage not available
            Object.defineProperty(window, 'localStorage', {
                value: undefined,
                writable: true,
            });

            const history = {
                past: [mockAction],
                future: [],
            };

            // Should not throw error
            await expect(provider.saveHistory(workflowId, history)).resolves.not.toThrow();
            await expect(provider.loadHistory(workflowId)).resolves.toEqual({ past: [], future: [] });
            await expect(provider.clearHistory(workflowId)).resolves.not.toThrow();

            // Restore localStorage
            Object.defineProperty(window, 'localStorage', {
                value: mockLocalStorage,
                writable: true,
            });
        });

        it('should handle JSON.stringify errors', async () => {
            const circularAction = {
                type: 'NODE_CREATE' as const,
                nodeId: 'node1',
                node: {} as any,
            };

            // Create circular reference
            circularAction.node = circularAction as any;

            const history = {
                past: [circularAction],
                future: [],
            };

            // Should not throw error
            await expect(provider.saveHistory(workflowId, history)).resolves.not.toThrow();
        });

        it('should handle JSON.parse errors', async () => {
            mockLocalStorage.getItem.mockReturnValue('{"invalid": json}');

            const result = await provider.loadHistory(workflowId);

            expect(result).toEqual({ past: [], future: [] });
        });
    });

    describe('performance', () => {
        it('should handle large history efficiently', async () => {
            const startTime = performance.now();

            const largeHistory = {
                past: Array(1000).fill(mockAction),
                future: Array(500).fill(mockAction),
            };

            await provider.saveHistory(workflowId, largeHistory);

            const endTime = performance.now();
            const duration = endTime - startTime;

            // Should complete within reasonable time (less than 100ms)
            expect(duration).toBeLessThan(100);
        });

        it('should handle rapid save operations', async () => {
            const promises = [];

            for (let i = 0; i < 10; i++) {
                const history = {
                    past: [mockAction],
                    future: [],
                };
                promises.push(provider.saveHistory(`${workflowId}-${i}`, history));
            }

            // All operations should complete successfully
            await expect(Promise.all(promises)).resolves.not.toThrow();
        });
    });
});
