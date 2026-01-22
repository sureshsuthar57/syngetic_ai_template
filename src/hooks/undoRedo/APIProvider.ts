import { UndoRedoProvider, ActionType, HistoryData } from './types';

export class APIProvider implements UndoRedoProvider {
    constructor(private workflowAPI: any) {
        if (!workflowAPI) {
            throw new Error('WorkflowAPI is required for API provider');
        }
    }

    async saveHistory(workflowId: string, past: ActionType[], future: ActionType[]): Promise<void> {
        try {
            const historyData: HistoryData = { past, future };

            // Call API endpoint: POST /workflow/{workflowId}/undo-redo/history
            await this.workflowAPI.saveUndoRedoHistory(workflowId, historyData);
        } catch (error) {
            console.error('Error saving undo/redo history to API:', error);
            throw error;
        }
    }

    async loadHistory(workflowId: string): Promise<HistoryData> {
        try {
            // Call API endpoint: GET /workflow/{workflowId}/undo-redo/history
            const response = await this.workflowAPI.loadUndoRedoHistory(workflowId);

            // Validate response structure
            if (!response || typeof response !== 'object') {
                console.warn('Invalid history response from API, returning empty history');
                return { past: [], future: [] };
            }

            return {
                past: Array.isArray(response.past) ? response.past : [],
                future: Array.isArray(response.future) ? response.future : []
            };
        } catch (error) {
            console.error('Error loading undo/redo history from API:', error);

            // Return empty history on error to prevent app crashes
            // In a real implementation, you might want to show a user notification
            return { past: [], future: [] };
        }
    }

    async clearHistory(workflowId: string): Promise<void> {
        try {
            // Call API endpoint: DELETE /workflow/{workflowId}/undo-redo/history
            await this.workflowAPI.clearUndoRedoHistory(workflowId);
        } catch (error) {
            console.error('Error clearing undo/redo history from API:', error);
            throw error;
        }
    }

    // Helper method to check if API is available
    async isAvailable(): Promise<boolean> {
        try {
            // You could implement a health check endpoint here
            // For now, we'll assume it's available if the workflowAPI exists
            return !!this.workflowAPI;
        } catch (error) {
            return false;
        }
    }

    // Helper method to get storage statistics (for debugging/monitoring)
    async getStorageStats(workflowId: string): Promise<{ pastCount: number; futureCount: number }> {
        try {
            const history = await this.loadHistory(workflowId);
            return {
                pastCount: history.past.length,
                futureCount: history.future.length
            };
        } catch (error) {
            console.error('Error getting storage stats:', error);
            return { pastCount: 0, futureCount: 0 };
        }
    }
}
