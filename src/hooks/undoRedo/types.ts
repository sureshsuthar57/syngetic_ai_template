import { Node, Edge, XYPosition } from '@xyflow/react';

// Action types for undo/redo operations
export type ActionType =
    | { type: 'NODE_CREATE'; nodeId: string; node: Node }
    | { type: 'NODE_DELETE'; nodeId: string; node: Node; connections: Edge[] }
    | { type: 'BULK_NODE_CREATE'; nodeIds: string[]; nodes: Node[]; connections: Edge[] }
    | { type: 'BULK_NODE_DELETE'; nodeIds: string[]; nodes: Node[]; connections: Edge[] }
    | { type: 'BULK_NODE_CUT_PASTE'; originalNodeIds: string[]; originalNodes: Node[]; originalConnections: Edge[]; newNodeIds: string[]; newNodes: Node[]; newConnections: Edge[] }
    | { type: 'NODE_MOVE'; nodeId: string; oldPosition: XYPosition; newPosition: XYPosition }
    | { type: 'PIN_CREATE'; nodeId: string; pinType: string; pin: any; oldPinMappings: any }
    | { type: 'PIN_DELETE'; nodeId: string; pinType: string; pin: any; oldPinMappings: any; connections: Edge[] }
    | { type: 'CONNECTION_CREATE'; edge: Edge }
    | { type: 'CONNECTION_DELETE'; edge: Edge }
    | { type: 'NODE_UPDATE'; nodeId: string; oldData: any; newData: any };

// Provider interface for undo/redo storage
export interface UndoRedoProvider {
    saveHistory(workflowId: string, past: ActionType[], future: ActionType[]): Promise<void>;
    loadHistory(workflowId: string): Promise<{ past: ActionType[]; future: ActionType[] }>;
    clearHistory(workflowId: string): Promise<void>;
}

// Provider type for factory
export type ProviderType = 'localStorage' | 'api';

// History structure
export interface HistoryData {
    past: ActionType[];
    future: ActionType[];
}

// Configuration for undo/redo system
export interface UndoRedoConfig {
    maxHistorySize: number;
    maxStorageSize: number;
    storageKeyPrefix: string;
}


export interface ParsedAttachment {
  fileName: string;
  mimeType?: string;
  sizeBytes?: number;
  dataUri?: string; // optional now
}
