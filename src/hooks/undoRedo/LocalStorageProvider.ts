import { UndoRedoProvider, ActionType, HistoryData, UndoRedoConfig } from './types';

export class LocalStorageProvider implements UndoRedoProvider {
    private readonly config: UndoRedoConfig = {
        maxHistorySize: 1000,
        maxStorageSize: 4 * 1024 * 1024, // 4MB
        storageKeyPrefix: 'workflow_history_'
    };

    async saveHistory(workflowId: string, past: ActionType[], future: ActionType[]): Promise<void> {
        try {
            // Sanitize data before storage
            const sanitizedPast = past.map(action => this.sanitizeData(action));
            const sanitizedFuture = future.map(action => this.sanitizeData(action));

            // Apply LRU eviction if needed
            const trimmedPast = this.applyLRUEviction(sanitizedPast);
            const trimmedFuture = this.applyLRUEviction(sanitizedFuture);

            const historyData: HistoryData = {
                past: trimmedPast,
                future: trimmedFuture
            };

            const key = this.getStorageKey(workflowId);
            const serializedData = JSON.stringify(historyData);

            // Check size before storing
            if (serializedData.length > this.config.maxStorageSize) {
                console.warn('History data too large, applying aggressive eviction');
                const evictedHistory = this.aggressiveEviction(historyData);
                localStorage.setItem(key, JSON.stringify(evictedHistory));
            } else {
                localStorage.setItem(key, serializedData);
            }
        } catch (error) {
            if (error instanceof DOMException && error.name === 'QuotaExceededError') {
                console.warn('localStorage quota exceeded, applying eviction');
                await this.handleQuotaError(workflowId, past, future);
            } else {
                console.error('Error saving history to localStorage:', error);
                throw error;
            }
        }
    }

    async loadHistory(workflowId: string): Promise<HistoryData> {
        try {
            const key = this.getStorageKey(workflowId);
            const storedData = localStorage.getItem(key);

            if (!storedData) {
                return { past: [], future: [] };
            }

            const historyData: HistoryData = JSON.parse(storedData);

            // Validate and sanitize loaded data
            return {
                past: this.validateAndSanitizeActions(historyData.past || []),
                future: this.validateAndSanitizeActions(historyData.future || [])
            };
        } catch (error) {
            console.error('Error loading history from localStorage:', error);
            // Return empty history on error to prevent app crashes
            return { past: [], future: [] };
        }
    }

    async clearHistory(workflowId: string): Promise<void> {
        try {
            const key = this.getStorageKey(workflowId);
            localStorage.removeItem(key);
        } catch (error) {
            console.error('Error clearing history from localStorage:', error);
            throw error;
        }
    }

    private getStorageKey(workflowId: string): string {
        return `${this.config.storageKeyPrefix}${workflowId}`;
    }

    private sanitizeData(data: any): any {
        if (!data || typeof data !== 'object') {
            return data;
        }

        // Remove sensitive fields that shouldn't be stored
        const sensitiveFields = ['token', 'apiKey', 'password', 'secret', 'auth'];
        const sanitized = { ...data };

        // Recursively sanitize nested objects
        const sanitizeRecursive = (obj: any): any => {
            if (Array.isArray(obj)) {
                return obj.map(item => sanitizeRecursive(item));
            }

            if (obj && typeof obj === 'object') {
                const result: any = {};
                for (const [key, value] of Object.entries(obj)) {
                    if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
                        // Skip sensitive fields
                        continue;
                    }
                    result[key] = sanitizeRecursive(value);
                }
                return result;
            }

            return obj;
        };

        return sanitizeRecursive(sanitized);
    }

    private applyLRUEviction(actions: ActionType[]): ActionType[] {
        if (actions.length <= this.config.maxHistorySize) {
            return actions;
        }

        // Keep only the most recent actions (LRU)
        const excessCount = actions.length - this.config.maxHistorySize;
        return actions.slice(excessCount);
    }

    private aggressiveEviction(historyData: HistoryData): HistoryData {
        // Keep only the most recent 100 actions from each stack
        const maxActions = 100;

        return {
            past: historyData.past.slice(-maxActions),
            future: historyData.future.slice(-maxActions)
        };
    }

    private async handleQuotaError(workflowId: string, past: ActionType[], future: ActionType[]): Promise<void> {
        try {
            // First, try to clear other workflow histories
            await this.clearOldWorkflowHistories();

            // Then try to save with aggressive eviction
            const evictedHistory = this.aggressiveEviction({ past, future });
            const key = this.getStorageKey(workflowId);
            localStorage.setItem(key, JSON.stringify(evictedHistory));
        } catch (error) {
            console.error('Failed to handle quota error:', error);
            // If all else fails, just clear the history for this workflow
            await this.clearHistory(workflowId);
        }
    }

    private async clearOldWorkflowHistories(): Promise<void> {
        try {
            const keysToRemove: string[] = [];

            // Find all workflow history keys
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith(this.config.storageKeyPrefix)) {
                    keysToRemove.push(key);
                }
            }

            // Remove oldest histories (simple heuristic: remove all but current)
            // In a real implementation, you might want to track access times
            keysToRemove.forEach(key => {
                localStorage.removeItem(key);
            });
        } catch (error) {
            console.error('Error clearing old workflow histories:', error);
        }
    }

    private validateAndSanitizeActions(actions: any[]): ActionType[] {
        if (!Array.isArray(actions)) {
            return [];
        }

        return actions
            .filter(action => action && typeof action === 'object' && action.type)
            .map(action => this.sanitizeData(action) as ActionType);
    }

    // Performance monitoring methods
    private measurePerformance<T>(operation: string, fn: () => T): T {
        const start = performance.now();
        const result = fn();
        const end = performance.now();

        if (end - start > 10) { // Log if operation takes more than 10ms
            console.warn(`Undo/Redo ${operation} took ${end - start}ms`);
        }

        return result;
    }
}
