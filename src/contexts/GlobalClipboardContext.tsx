import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Node, Edge } from '@xyflow/react';

export interface GlobalClipboardData {
    id: string;
    nodes: Node[];
    edges: Edge[];
    timestamp: number;
    type: 'copy' | 'cut';
    sourceWorkflowId: string;
    sourceAgentId: string;
    nodeTypes: string[]; // Store the node types used
}

interface GlobalClipboardContextType {
    clipboard: GlobalClipboardData | null;
    clipboardHistory: GlobalClipboardData[];
    setClipboard: (data: GlobalClipboardData | null) => void;
    clearClipboard: () => void;
    clearAllClipboard: () => void;
    isClipboardValid: () => boolean;
    copyToGlobalClipboard: (data: Omit<GlobalClipboardData, 'timestamp' | 'id'>) => void;
    getClipboardHistory: () => GlobalClipboardData[];
    selectFromHistory: (id: string) => void;
}

const GlobalClipboardContext = createContext<GlobalClipboardContextType | undefined>(undefined);

export const useGlobalClipboard = () => {
    const context = useContext(GlobalClipboardContext);
    if (!context) {
        throw new Error('useGlobalClipboard must be used within a GlobalClipboardProvider');
    }
    return context;
};

interface GlobalClipboardProviderProps {
    children: ReactNode;
}

export const GlobalClipboardProvider: React.FC<GlobalClipboardProviderProps> = ({ children }) => {
    const [clipboard, setClipboard] = useState<GlobalClipboardData | null>(null);
    const [clipboardHistory, setClipboardHistory] = useState<GlobalClipboardData[]>([]);

    const clearClipboard = useCallback(() => {
        setClipboard(null);
    }, []);

    const clearAllClipboard = useCallback(() => {
        setClipboard(null);
        setClipboardHistory([]);
    }, []);

    const isClipboardValid = useCallback(() => {
        if (!clipboard) return false;
        const CLIPBOARD_EXPIRY_MS = 60 * 60 * 1000; // 1 hour
        return Date.now() - clipboard.timestamp < CLIPBOARD_EXPIRY_MS;
    }, [clipboard]);

    const copyToGlobalClipboard = useCallback((data: Omit<GlobalClipboardData, 'timestamp' | 'id'>) => {
        const clipboardData: GlobalClipboardData = {
            ...data,
            id: `clipboard_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            timestamp: Date.now()
        };

        setClipboard(clipboardData);

        // Add to history and maintain max 20 items (FIFO)
        setClipboardHistory(prev => {
            const newHistory = [clipboardData, ...prev.filter(item => item.id !== clipboardData.id)];
            return newHistory.slice(0, 20); // Keep only last 20 items
        });
    }, []);

    const getClipboardHistory = useCallback(() => {
        const CLIPBOARD_EXPIRY_MS = 60 * 60 * 1000; // 1 hour
        const now = Date.now();

        // Filter out expired items
        const validHistory = clipboardHistory.filter(item =>
            now - item.timestamp < CLIPBOARD_EXPIRY_MS
        );

        // Update history if any items were expired
        if (validHistory.length !== clipboardHistory.length) {
            setClipboardHistory(validHistory);
        }

        return validHistory;
    }, [clipboardHistory]);

    const selectFromHistory = useCallback((id: string) => {
        const item = clipboardHistory.find(item => item.id === id);
        if (item && isClipboardValid()) {
            setClipboard(item);
        }
    }, [clipboardHistory, isClipboardValid]);

    const value: GlobalClipboardContextType = {
        clipboard,
        clipboardHistory,
        setClipboard,
        clearClipboard,
        clearAllClipboard,
        isClipboardValid,
        copyToGlobalClipboard,
        getClipboardHistory,
        selectFromHistory
    };

    return (
        <GlobalClipboardContext.Provider value={value}>
            {children}
        </GlobalClipboardContext.Provider>
    );
};
