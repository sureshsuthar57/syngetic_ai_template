import { ProviderFactory } from '../ProviderFactory';
import { LocalStorageProvider } from '../LocalStorageProvider';
import { APIProvider } from '../APIProvider';

// Mock the providers
jest.mock('../LocalStorageProvider', () => ({
    LocalStorageProvider: jest.fn(() => ({
        saveHistory: jest.fn(),
        loadHistory: jest.fn(),
        clearHistory: jest.fn(),
    })),
}));

jest.mock('../APIProvider', () => ({
    APIProvider: jest.fn(() => ({
        saveHistory: jest.fn(),
        loadHistory: jest.fn(),
        clearHistory: jest.fn(),
    })),
}));

describe('ProviderFactory', () => {
    const mockWorkflowAPI = {
        saveUndoRedoHistory: jest.fn(),
        loadUndoRedoHistory: jest.fn(),
        clearUndoRedoHistory: jest.fn(),
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('createProvider', () => {
        it('should create LocalStorageProvider for localStorage type', () => {
            const provider = ProviderFactory.createProvider('localStorage', mockWorkflowAPI);

            expect(LocalStorageProvider).toHaveBeenCalled();
            expect(APIProvider).not.toHaveBeenCalled();
            expect(provider).toBeDefined();
        });

        it('should create APIProvider for api type', () => {
            const provider = ProviderFactory.createProvider('api', mockWorkflowAPI);

            expect(APIProvider).toHaveBeenCalledWith(mockWorkflowAPI);
            expect(LocalStorageProvider).not.toHaveBeenCalled();
            expect(provider).toBeDefined();
        });

        it('should fallback to LocalStorageProvider for unknown type', () => {
            const provider = ProviderFactory.createProvider('unknown' as any, mockWorkflowAPI);

            expect(LocalStorageProvider).toHaveBeenCalled();
            expect(APIProvider).not.toHaveBeenCalled();
            expect(provider).toBeDefined();
        });

        it('should handle undefined workflowAPI for localStorage', () => {
            const provider = ProviderFactory.createProvider('localStorage', undefined);

            expect(LocalStorageProvider).toHaveBeenCalled();
            expect(provider).toBeDefined();
        });

        it('should handle undefined workflowAPI for api type', () => {
            const provider = ProviderFactory.createProvider('api', undefined);

            expect(APIProvider).toHaveBeenCalledWith(undefined);
            expect(provider).toBeDefined();
        });

        it('should handle null workflowAPI', () => {
            const provider = ProviderFactory.createProvider('api', null);

            expect(APIProvider).toHaveBeenCalledWith(null);
            expect(provider).toBeDefined();
        });
    });

    describe('error handling', () => {
        it('should handle provider creation errors gracefully', () => {
            // Mock LocalStorageProvider to throw error
            (LocalStorageProvider as jest.Mock).mockImplementation(() => {
                throw new Error('Provider creation failed');
            });

            expect(() => ProviderFactory.createProvider('localStorage', mockWorkflowAPI)).toThrow('Provider creation failed');
        });

        it('should handle APIProvider creation errors gracefully', () => {
            // Mock APIProvider to throw error
            (APIProvider as jest.Mock).mockImplementation(() => {
                throw new Error('API Provider creation failed');
            });

            expect(() => ProviderFactory.createProvider('api', mockWorkflowAPI)).toThrow('API Provider creation failed');
        });
    });

    describe('provider types', () => {
        it('should handle all valid provider types', () => {
            const localStorageProvider = ProviderFactory.createProvider('localStorage', mockWorkflowAPI);
            const apiProvider = ProviderFactory.createProvider('api', mockWorkflowAPI);

            expect(localStorageProvider).toBeDefined();
            expect(apiProvider).toBeDefined();
            expect(localStorageProvider).not.toBe(apiProvider);
        });

        it('should handle case sensitivity', () => {
            const provider1 = ProviderFactory.createProvider('localStorage', mockWorkflowAPI);
            const provider2 = ProviderFactory.createProvider('LOCALSTORAGE' as any, mockWorkflowAPI);

            expect(provider1).toBeDefined();
            expect(provider2).toBeDefined();
            // Should fallback to LocalStorageProvider for unknown case
            expect(LocalStorageProvider).toHaveBeenCalledTimes(2);
        });
    });
});
