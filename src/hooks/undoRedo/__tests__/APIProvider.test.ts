import { APIProvider } from '../APIProvider';
import { ActionType } from '../types';

describe('APIProvider', () => {
    let provider: any;
    let mockWorkflowAPI: any;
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
        mockWorkflowAPI = {
            saveUndoRedoHistory: jest.fn(),
            loadUndoRedoHistory: jest.fn(),
            clearUndoRedoHistory: jest.fn(),
        };

        provider = APIProvider(mockWorkflowAPI);
        jest.clearAllMocks();
    });

    describe('saveHistory', () => {
        it('should save history via API', async () => {
            const history = {
                past: [mockAction],
                future: [],
            };

            mockWorkflowAPI.saveUndoRedoHistory.mockResolvedValue({ success: true });

            await provider.saveHistory(workflowId, history);

            expect(mockWorkflowAPI.saveUndoRedoHistory).toHaveBeenCalledWith(
                workflowId,
                history
            );
        });

        it('should handle API errors gracefully', async () => {
            const history = {
                past: [mockAction],
                future: [],
            };

            mockWorkflowAPI.saveUndoRedoHistory.mockRejectedValue(
                new Error('API Error')
            );

            // Should not throw error
            await expect(provider.saveHistory(workflowId, history)).resolves.not.toThrow();

            expect(mockWorkflowAPI.saveUndoRedoHistory).toHaveBeenCalledWith(
                workflowId,
                history
            );
        });

        it('should handle network timeout', async () => {
            const history = {
                past: [mockAction],
                future: [],
            };

            mockWorkflowAPI.saveUndoRedoHistory.mockRejectedValue(
                new Error('Network timeout')
            );

            // Should not throw error
            await expect(provider.saveHistory(workflowId, history)).resolves.not.toThrow();
        });
    });

    describe('loadHistory', () => {
        it('should load history via API', async () => {
            const history = {
                past: [mockAction],
                future: [],
            };

            mockWorkflowAPI.loadUndoRedoHistory.mockResolvedValue(history);

            const result = await provider.loadHistory(workflowId);

            expect(mockWorkflowAPI.loadUndoRedoHistory).toHaveBeenCalledWith(workflowId);
            expect(result).toEqual(history);
        });

        it('should return empty history on API error', async () => {
            mockWorkflowAPI.loadUndoRedoHistory.mockRejectedValue(
                new Error('API Error')
            );

            const result = await provider.loadHistory(workflowId);

            expect(result).toEqual({ past: [], future: [] });
        });

        it('should handle invalid response data', async () => {
            mockWorkflowAPI.loadUndoRedoHistory.mockResolvedValue({
                invalid: 'data',
            });

            const result = await provider.loadHistory(workflowId);

            expect(result).toEqual({ past: [], future: [] });
        });

        it('should handle null response', async () => {
            mockWorkflowAPI.loadUndoRedoHistory.mockResolvedValue(null);

            const result = await provider.loadHistory(workflowId);

            expect(result).toEqual({ past: [], future: [] });
        });

        it('should handle missing past/future fields', async () => {
            mockWorkflowAPI.loadUndoRedoHistory.mockResolvedValue({
                past: [mockAction],
                // missing future field
            });

            const result = await provider.loadHistory(workflowId);

            expect(result).toEqual({ past: [], future: [] });
        });
    });

    describe('clearHistory', () => {
        it('should clear history via API', async () => {
            mockWorkflowAPI.clearUndoRedoHistory.mockResolvedValue(undefined);

            await provider.clearHistory(workflowId);

            expect(mockWorkflowAPI.clearUndoRedoHistory).toHaveBeenCalledWith(workflowId);
        });

        it('should handle API errors gracefully', async () => {
            mockWorkflowAPI.clearUndoRedoHistory.mockRejectedValue(
                new Error('API Error')
            );

            // Should not throw error
            await expect(provider.clearHistory(workflowId)).resolves.not.toThrow();

            expect(mockWorkflowAPI.clearUndoRedoHistory).toHaveBeenCalledWith(workflowId);
        });

        it('should handle 404 errors (history not found)', async () => {
            const error = new Error('Not Found');
            (error as any).status = 404;
            mockWorkflowAPI.clearUndoRedoHistory.mockRejectedValue(error);

            // Should not throw error
            await expect(provider.clearHistory(workflowId)).resolves.not.toThrow();
        });
    });

    describe('error handling', () => {
        it('should handle undefined workflowAPI', () => {
            expect(() => APIProvider(undefined)).not.toThrow();
        });

        it('should handle missing API methods', () => {
            const incompleteAPI = {
                saveUndoRedoHistory: jest.fn(),
                // missing other methods
            };

            expect(() => APIProvider(incompleteAPI)).not.toThrow();
        });

        it('should handle API method errors', async () => {
            const errorAPI = {
                saveUndoRedoHistory: jest.fn().mockRejectedValue(new Error('Save failed')),
                loadUndoRedoHistory: jest.fn().mockRejectedValue(new Error('Load failed')),
                clearUndoRedoHistory: jest.fn().mockRejectedValue(new Error('Clear failed')),
            };

            const errorProvider = APIProvider(errorAPI);

            // All operations should handle errors gracefully
            await expect(errorProvider.saveHistory(workflowId, { past: [], future: [] })).resolves.not.toThrow();
            await expect(errorProvider.loadHistory(workflowId)).resolves.toEqual({ past: [], future: [] });
            await expect(errorProvider.clearHistory(workflowId)).resolves.not.toThrow();
        });
    });

    describe('performance', () => {
        it('should handle concurrent operations', async () => {
            const promises = [];

            for (let i = 0; i < 5; i++) {
                const history = {
                    past: [mockAction],
                    future: [],
                };
                promises.push(provider.saveHistory(`${workflowId}-${i}`, history));
            }

            // All operations should complete successfully
            await expect(Promise.all(promises)).resolves.not.toThrow();
        });

        it('should handle large payloads', async () => {
            const largeHistory = {
                past: Array(1000).fill(mockAction),
                future: Array(500).fill(mockAction),
            };

            mockWorkflowAPI.saveUndoRedoHistory.mockResolvedValue({ success: true });

            await provider.saveHistory(workflowId, largeHistory);

            expect(mockWorkflowAPI.saveUndoRedoHistory).toHaveBeenCalledWith(
                workflowId,
                largeHistory
            );
        });
    });
});
