import { ProviderType, UndoRedoConfig } from '@/hooks/undoRedo/types';

// Configuration for Undo/Redo functionality
export const undoRedoConfig: UndoRedoConfig = {
    // Choose 'localStorage' for client-side only, 'api' for backend-managed history
    provider: (import.meta.env.VITE_UNDO_REDO_PROVIDER || 'localStorage') as ProviderType,
    // Maximum number of actions to store in history
    maxHistorySize: 1000,
    // Debounce time for actions like node movement or detail updates (in ms)
    debounceTime: 300,
    // Enable or disable undo/redo functionality globally
    enableUndoRedo: import.meta.env.VITE_ENABLE_UNDO_REDO === 'true' || true,
};

// Future backend endpoints (for documentation and future implementation)
export const UNDO_REDO_ENDPOINTS = {
    SAVE_HISTORY: '/workflow/:workflowId/undo-redo/history',
    LOAD_HISTORY: '/workflow/:workflowId/undo-redo/history',
    CLEAR_HISTORY: '/workflow/:workflowId/undo-redo/history'
};

// Helper functions for easy access
export const getUndoRedoProvider = (): ProviderType => undoRedoConfig.provider;
export const getMaxHistorySize = (): number => undoRedoConfig.maxHistorySize;
export const getDebounceTime = (): number => undoRedoConfig.debounceTime;
export const isUndoRedoEnabled = (): boolean => undoRedoConfig.enableUndoRedo;

// Environment variable documentation
/*
To switch to backend-based undo/redo, set these environment variables:

VITE_UNDO_REDO_PROVIDER=api
VITE_ENABLE_UNDO_REDO=true

Or modify this file directly:
undoRedoConfig.provider = 'api';
*/