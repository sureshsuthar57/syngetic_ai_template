import {useCallback, useEffect, useState} from 'react';
import {Edge, Node} from '@xyflow/react';
import {ActionType, ProviderType} from './undoRedo/types';
import {ProviderFactory} from './undoRedo/ProviderFactory';
import {getDebounceTime, getMaxHistorySize, getUndoRedoProvider, isUndoRedoEnabled} from '@/config/undoRedoConfig';

export interface UseUndoRedoParams {
    workflowId: string;
    nodes: Node[];
    setNodes: (nodes: Node[]) => void;
    edges: Edge[];
    setEdges: (edges: Edge[]) => void;
    workflowAPI: any;
    nodeTypes?: any[]; // For checking default pins
    providerType?: ProviderType;
    isDebugMode?: boolean;
}

export interface UseUndoRedoReturn {
    recordAction: (action: ActionType) => void;
    undo: () => Promise<string | null>; // Returns affected node ID
    redo: () => Promise<string | null>; // Returns affected node ID
    canUndo: boolean;
    canRedo: boolean;
    clearHistory: () => Promise<void>;
    cleanupHistoryForDeletedItem: (itemType: 'node' | 'pin' | 'connection', itemId: string) => void;
    cleanupHistoryForDeletedItems: (deletions: Array<{ type: 'node' | 'pin' | 'connection', id: string }>) => void;
    isProcessing: boolean;
    historyStats: {
        pastCount: number;
        futureCount: number;
    };
}

// Snapshot manager for workflow state (initial, updates, deletes)
const SNAPSHOT_KEY_PREFIX = 'workflow_snapshot_';

function readSnapshot(workflowId: string) {
    try {
        const raw = localStorage.getItem(`${SNAPSHOT_KEY_PREFIX}${workflowId}`);
        return raw ? JSON.parse(raw) : {initial: null, updates: [], deletes: []};
    } catch {
        return {initial: null, updates: [], deletes: []};
    }
}

function writeSnapshot(workflowId: string, data: any) {
    try {
        localStorage.setItem(`${SNAPSHOT_KEY_PREFIX}${workflowId}`, JSON.stringify(data));
    } catch (e) {
        console.warn('Failed to write workflow snapshot', e);
    }
}

export function snapshotInitialWorkflow(workflowId: string, nodes: any[], edges: any[]) {
    const snap = readSnapshot(workflowId);
    if (!snap.initial) {
        snap.initial = {nodes, edges, at: Date.now()};
        writeSnapshot(workflowId, snap);
    }
}

export function snapshotNodeAdded(workflowId: string, node: any) {
    const snap = readSnapshot(workflowId);
    snap.updates.push({type: 'node_added', node, at: Date.now()});
    writeSnapshot(workflowId, snap);
}

export function snapshotNodeDeleted(workflowId: string, node: any, connections: any[]) {
    const snap = readSnapshot(workflowId);
    // store final state using labels/types rather than ids for resilience
    snap.deletes.push({
        type: 'node_deleted',
        node: {
            label: node?.data?.label,
            nodeType: node?.data?.nodeType || node?.type,
            pins: node?.data?.pinMappings,
            position: node?.position,
        },
        connections: (connections || []).map(c => ({
            source_node: c.source,
            destination_node: c.target,
            source_pin: (c.data as any)?.serverData?.source_pin,
            destination_pin: (c.data as any)?.serverData?.destination_pin,
            source_handle: c.sourceHandle,
            destination_handle: c.targetHandle,
        })),
        at: Date.now()
    });
    writeSnapshot(workflowId, snap);
}

export const useUndoRedo = ({
                                workflowId,
                                nodes,
                                setNodes,
                                edges,
                                setEdges,
                                workflowAPI,
                                nodeTypes = [],
                                providerType,
                                isDebugMode = false
                            }: UseUndoRedoParams): UseUndoRedoReturn => {
    // Get configuration values
    const configProviderType = providerType || getUndoRedoProvider();
    const maxHistorySize = getMaxHistorySize();
    const debounceTime = getDebounceTime();
    const isEnabled = isUndoRedoEnabled();

    // Create provider instance
    const [provider] = useState(() =>
        ProviderFactory.createProvider(configProviderType, workflowAPI)
    );

    // Helper function to check if a pin is a default pin
    const isDefaultPin = useCallback((nodeTypeId: string, pinType: 'input_pins' | 'output_pins' | 'next_pins' | 'trigger_pins', pinName: string) => {
        const nodeType = nodeTypes.find(nt => nt.id === nodeTypeId);
        const defaultPins = nodeType?.pins?.[pinType] || [];
        return defaultPins.some(pin => pin.name === pinName);
    }, [nodeTypes]);

    // History state
    const [past, setPast] = useState<ActionType[]>([]);
    const [future, setFuture] = useState<ActionType[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isInitialized, setIsInitialized] = useState(false);
    const [pendingCleanup, setPendingCleanup] = useState<Array<{
        type: 'node' | 'pin' | 'connection';
        id: string
    }>>([]);

    // Check if undo/redo is disabled or in debug mode
    const isDisabled = !isEnabled || isDebugMode;

    // Load history on mount and when workflowId changes
    useEffect(() => {
        const loadHistory = async () => {
            try {
                setIsProcessing(true);
                const history = await provider.loadHistory(workflowId);
                setPast(history.past || []);
                setFuture(history.future || []);
                setIsInitialized(true);
            } catch (error) {
                console.error('Failed to load undo/redo history:', error);
                // Initialize with empty history on error
                setPast([]);
                setFuture([]);
                setIsInitialized(true);
            } finally {
                setIsProcessing(false);
            }
        };

        loadHistory();
    }, [workflowId, provider]);

    // Save history when it changes (but not on initial load)
    useEffect(() => {
        if (!isInitialized) return;

        const saveHistory = async () => {
            try {
                await provider.saveHistory(workflowId, past, future);
            } catch (error) {
                console.error('Failed to save undo/redo history:', error);
                // Don't throw error to prevent app crashes
            }
        };

        saveHistory();
    }, [past, future, workflowId, provider, isInitialized]);

    // Record a new action
    const recordAction = useCallback((action: ActionType) => {
        if (!isInitialized || isDisabled) return;

        setPast(prev => [...prev, action]);
        setFuture([]); // Clear redo stack when new action is recorded
    }, [isInitialized, isDisabled]);

    // Execute undo operation for a specific action
    const executeUndo = useCallback(async (action: ActionType): Promise<void> => {
        try {
            switch (action.type) {
                case 'NODE_CREATE':
                    // Delete the node from state and API
                    setNodes(prev => prev.filter(node => node.id !== action.nodeId));
                    await workflowAPI.deleteNode(workflowId, action.nodeId);
                    // Remove any connections to/from this node
                    setEdges(prev => prev.filter(edge =>
                        edge.source !== action.nodeId && edge.target !== action.nodeId
                    ));
                    break;

                case 'BULK_NODE_CREATE':
                    // Handle bulk node creation undo - delete all created nodes
                    for (const nodeId of action.nodeIds) {
                        try {
                            await workflowAPI.deleteNode(workflowId, nodeId);
                        } catch (error) {
                            console.error(`Failed to delete node ${nodeId}:`, error);
                        }
                    }

                    // Remove all nodes from local state
                    setNodes(prev => prev.filter(node => !action.nodeIds.includes(node.id)));

                    // Remove any connections to/from these nodes
                    setEdges(prev => prev.filter(edge =>
                        !action.nodeIds.includes(edge.source) && !action.nodeIds.includes(edge.target)
                    ));
                    break;

                case 'BULK_NODE_CUT_PASTE':
                    // Handle cut/paste undo - delete pasted nodes and restore original nodes
                    // Step 1: Delete the pasted nodes
                    for (const nodeId of action.newNodeIds) {
                        try {
                            await workflowAPI.deleteNode(workflowId, nodeId);
                        } catch (error) {
                            console.error(`Failed to delete pasted node ${nodeId}:`, error);
                        }
                    }

                    // Step 2: Remove pasted nodes from local state
                    setNodes(prev => prev.filter(node => !action.newNodeIds.includes(node.id)));
                    setEdges(prev => prev.filter(edge =>
                        !action.newNodeIds.includes(edge.source) && !action.newNodeIds.includes(edge.target)
                    ));

                    // Step 3: Restore original nodes
                    const recreatedNodeIds: string[] = [];
                    const nodeIdMappings: { [oldId: string]: string } = {};

                    // First, recreate all original nodes and store ID mappings
                    for (let i = 0; i < action.originalNodes.length; i++) {
                        const node = action.originalNodes[i];
                        const nodeType = node.data?.nodeType || node.type || 'Entry';
                        const createdNode = await workflowAPI.createNode(workflowId, nodeType);
                        recreatedNodeIds.push(createdNode.id);
                        nodeIdMappings[node.id] = createdNode.id;

                        // Update the node with all its details
                        await workflowAPI.updateNode(workflowId, {
                            id: createdNode.id,
                            workflow_id: workflowId,
                            label: node.data?.label || node.data?.nodeType || 'Node',
                            nodeData: {
                                x: node.position.x,
                                y: node.position.y
                            },
                            nodeType: nodeType,
                            pins: {
                                input_pins: (node.data as any)?.pinMappings?.input_pins || [],
                                output_pins: (node.data as any)?.pinMappings?.output_pins || [],
                                next_pins: (node.data as any)?.pinMappings?.next_pins || [],
                                trigger_pins: (node.data as any)?.pinMappings?.trigger_pins || []
                            }
                        });
                    }

                    // Step 4: Add recreated original nodes to local state
                    const recreatedNodes = action.originalNodes.map((node, index) => ({
                        ...node,
                        id: recreatedNodeIds[index]
                    }));
                    setNodes(prev => [...prev, ...recreatedNodes]);

                    // Step 5: Restore original connections
                    const bulkValidConnections = action.originalConnections.filter(connection => {
                        const sourceExists = nodeIdMappings[connection.source] !== undefined ||
                            nodes.some(node => node.id === connection.source);
                        const targetExists = nodeIdMappings[connection.target] !== undefined ||
                            nodes.some(node => node.id === connection.target);
                        return sourceExists && targetExists;
                    });

                    for (const connection of bulkValidConnections) {
                        try {
                            let sourceNodeId = connection.source;
                            let targetNodeId = connection.target;
                            let sourcePinId = (connection.data as any)?.serverData?.source_pin;
                            let destinationPinId = (connection.data as any)?.serverData?.destination_pin;

                            // Update node IDs if they were recreated
                            if (nodeIdMappings[connection.source]) {
                                sourceNodeId = nodeIdMappings[connection.source];
                            }
                            if (nodeIdMappings[connection.target]) {
                                targetNodeId = nodeIdMappings[connection.target];
                            }

                            if (sourcePinId && destinationPinId) {
                                const newConnection = await workflowAPI.createConnection(
                                    workflowId,
                                    sourceNodeId,
                                    sourcePinId,
                                    targetNodeId,
                                    destinationPinId
                                );

                                // Create updated edge with new IDs
                                const updatedEdge = {
                                    ...connection,
                                    id: newConnection.id,
                                    source: sourceNodeId,
                                    target: targetNodeId,
                                    data: {
                                        ...connection.data,
                                        serverData: newConnection
                                    }
                                };

                                // Add to edges state
                                setEdges(prev => [...prev, updatedEdge]);
                            }
                        } catch (error) {
                            console.error(`Failed to restore original connection ${connection.id}:`, error);
                        }
                    }

                    // Store the recreated node IDs for redo
                    (action as any).recreatedNodeIds = recreatedNodeIds;
                    break;

                case 'BULK_NODE_DELETE':
                    // Handle bulk node deletion undo - recreate all deleted nodes
                    const recreatedDeleteNodeIds: string[] = [];
                    const deleteNodeIdMappings: { [oldId: string]: string } = {};

                    // First, recreate all nodes and store ID mappings
                    for (let i = 0; i < action.nodes.length; i++) {
                        const node = action.nodes[i];
                        const nodeType = node.data?.nodeType || node.type || 'Entry';
                        const createdNode = await workflowAPI.createNode(workflowId, nodeType);
                        recreatedDeleteNodeIds.push(createdNode.id);
                        deleteNodeIdMappings[node.id] = createdNode.id;

                        // Update the node with all its details
                        await workflowAPI.updateNode(workflowId, {
                            id: createdNode.id,
                            workflow_id: workflowId,
                            label: node.data?.label || node.data?.nodeType || 'Node',
                            nodeData: {
                                x: node.position.x,
                                y: node.position.y
                            },
                            nodeType: nodeType,
                            pins: {
                                input_pins: (node.data as any)?.pinMappings?.input_pins || [],
                                output_pins: (node.data as any)?.pinMappings?.output_pins || [],
                                next_pins: (node.data as any)?.pinMappings?.next_pins || [],
                                trigger_pins: (node.data as any)?.pinMappings?.trigger_pins || []
                            }
                        });
                    }

                    // Add recreated nodes to local state FIRST
                    const recreatedDeleteNodes = action.nodes.map((node, index) => ({
                        ...node,
                        id: recreatedDeleteNodeIds[index]
                    }));
                    setNodes(prev => [...prev, ...recreatedDeleteNodes]);

                    // Now restore connections with updated node IDs
                    console.log(`Restoring connections for bulk delete undo:`, action.connections);

                    const deleteValidConnections = action.connections.filter(connection => {
                        // Check if source/target nodes exist (including the recreated nodes and existing nodes)
                        const sourceExists = deleteNodeIdMappings[connection.source] !== undefined ||
                            nodes.some(node => node.id === connection.source);
                        const targetExists = deleteNodeIdMappings[connection.target] !== undefined ||
                            nodes.some(node => node.id === connection.target);
                        return sourceExists && targetExists;
                    });

                    console.log(`Valid connections to restore:`, deleteValidConnections);

                    for (const connection of deleteValidConnections) {
                        try {
                            console.log(`Restoring connection: ${connection.id}`);

                            let sourceNodeId = connection.source;
                            let targetNodeId = connection.target;
                            let sourcePinId = (connection.data as any)?.serverData?.source_pin;
                            let destinationPinId = (connection.data as any)?.serverData?.destination_pin;

                            // Update node IDs if they were recreated
                            if (deleteNodeIdMappings[connection.source]) {
                                sourceNodeId = deleteNodeIdMappings[connection.source];
                            }
                            if (deleteNodeIdMappings[connection.target]) {
                                targetNodeId = deleteNodeIdMappings[connection.target];
                            }

                            if (sourcePinId && destinationPinId) {
                                const newConnection = await workflowAPI.createConnection(
                                    workflowId,
                                    sourceNodeId,
                                    sourcePinId,
                                    targetNodeId,
                                    destinationPinId
                                );

                                // Create updated edge with new IDs
                                const updatedEdge = {
                                    ...connection,
                                    id: newConnection.id,
                                    source: sourceNodeId,
                                    target: targetNodeId,
                                    data: {
                                        ...connection.data,
                                        serverData: {
                                            ...(connection.data as any)?.serverData,
                                            source_pin: sourcePinId,
                                            destination_pin: destinationPinId
                                        }
                                    }
                                };

                                // Add to edges state
                                setEdges(prev => [...prev, updatedEdge]);
                                console.log(`Successfully restored connection: ${connection.id} -> ${newConnection.id}`);
                            } else {
                                console.warn(`Missing pin IDs for connection ${connection.id}:`, {
                                    sourcePinId,
                                    destinationPinId,
                                    connection
                                });
                            }
                        } catch (error) {
                            console.error(`Failed to restore connection ${connection.id}:`, error);
                        }
                    }

                    // Store the recreated node IDs for redo
                    (action as any).recreatedNodeIds = recreatedDeleteNodeIds;
                    break;

                case 'NODE_DELETE':
                    // Step 1: Create the node via API with just the nodeType
                    const nodeType = action.node.data?.nodeType || action.node.type || 'Entry';
                    const createdNode = await workflowAPI.createNode(workflowId, nodeType);

                    // Step 2: Update the node with all its details (position, data, etc.)
                    await workflowAPI.updateNode(workflowId, {
                        id: createdNode.id, // Use the ID from the created node
                        workflow_id: workflowId,
                        label: action.node.data?.label || action.node.data?.nodeType || 'Node',
                        nodeData: {
                            x: action.node.position.x,
                            y: action.node.position.y
                        },
                        nodeType: nodeType,
                        pins: {
                            input_pins: (action.node.data as any)?.pinMappings?.input_pins || [],
                            output_pins: (action.node.data as any)?.pinMappings?.output_pins || [],
                            next_pins: (action.node.data as any)?.pinMappings?.next_pins || [],
                            trigger_pins: (action.node.data as any)?.pinMappings?.trigger_pins || []
                        }
                    });

                    // Step 3: Create ID mapping for the recreated node
                    const nodeIdMapping = {
                        oldId: action.node.id,
                        newId: createdNode.id
                    };
                    // Mark the recreated node id on the action so REDO can delete the correct node
                    (action as any).recreatedNodeId = createdNode.id;

                    // Step 4: Recreate custom pins and track their ID mappings
                    const pinIdMappings: { [oldId: string]: string } = {};
                    const originalPinMappings = (action.node.data as any)?.pinMappings || {};

                    // Recreate input pins (only custom pins, not default pins)
                    for (const pin of originalPinMappings.input_pins || []) {
                        if (pin.id && !pin.isSystemPin && !isDefaultPin(nodeType, 'input_pins', pin.name)) {
                            try {
                                const createdPin = await workflowAPI.createInputPin(workflowId, createdNode.id, pin.name);
                                pinIdMappings[pin.id] = createdPin.id;
                                console.log(`Recreated custom input pin: ${pin.name} (${pin.id} -> ${createdPin.id})`);
                            } catch (error) {
                                console.warn('Failed to recreate input pin:', pin, error);
                            }
                        } else if (pin.id && isDefaultPin(nodeType, 'input_pins', pin.name)) {
                            console.log(`Skipping default input pin: ${pin.name}`);
                        }
                    }

                    // Recreate output pins (only custom pins, not default pins)
                    for (const pin of originalPinMappings.output_pins || []) {
                        if (pin.id && !pin.isSystemPin && !isDefaultPin(nodeType, 'output_pins', pin.name)) {
                            try {
                                const createdPin = await workflowAPI.createOutputPin(workflowId, createdNode.id, pin.name);
                                pinIdMappings[pin.id] = createdPin.id;
                                console.log(`Recreated custom output pin: ${pin.name} (${pin.id} -> ${createdPin.id})`);
                            } catch (error) {
                                console.warn('Failed to recreate output pin:', pin, error);
                            }
                        } else if (pin.id && isDefaultPin(nodeType, 'output_pins', pin.name)) {
                            console.log(`Skipping default output pin: ${pin.name}`);
                        }
                    }

                    // Recreate next pins (only custom pins, not default pins)
                    for (const pin of originalPinMappings.next_pins || []) {
                        if (pin.id && !pin.isSystemPin && !isDefaultPin(nodeType, 'next_pins', pin.name)) {
                            try {
                                const createdPin = await workflowAPI.createNextPin(workflowId, createdNode.id, pin.name);
                                pinIdMappings[pin.id] = createdPin.id;
                                console.log(`Recreated custom next pin: ${pin.name} (${pin.id} -> ${createdPin.id})`);
                            } catch (error) {
                                console.warn('Failed to recreate next pin:', pin, error);
                            }
                        } else if (pin.id && isDefaultPin(nodeType, 'next_pins', pin.name)) {
                            console.log(`Skipping default next pin: ${pin.name}`);
                        }
                    }

                    // Build quick lookup for default pins returned by createNode (by type+name)
                    const defaultPinNameToId: Record<string, Record<string, string>> = {
                        input_pins: Object.fromEntries((createdNode.pins?.input_pins || []).map((p: any) => [p.name, p.id])),
                        output_pins: Object.fromEntries((createdNode.pins?.output_pins || []).map((p: any) => [p.name, p.id])),
                        next_pins: Object.fromEntries((createdNode.pins?.next_pins || []).map((p: any) => [p.name, p.id])),
                        trigger_pins: Object.fromEntries((createdNode.pins?.trigger_pins || []).map((p: any) => [p.name, p.id]))
                    };

                    // Step 5: Update the node in state with new ID and pin mappings
                    const recreatedNode = {
                        ...action.node,
                        id: createdNode.id,
                        data: {
                            ...action.node.data,
                            pinMappings: {
                                input_pins: (originalPinMappings.input_pins || []).map((pin: any) => ({
                                    ...pin,
                                    id: pinIdMappings[pin.id] || pin.id // Use new ID if available
                                })),
                                output_pins: (originalPinMappings.output_pins || []).map((pin: any) => ({
                                    ...pin,
                                    id: pinIdMappings[pin.id] || pin.id
                                })),
                                next_pins: (originalPinMappings.next_pins || []).map((pin: any) => ({
                                    ...pin,
                                    id: pinIdMappings[pin.id] || pin.id
                                })),
                                trigger_pins: originalPinMappings.trigger_pins || []
                            }
                        }
                    };
                    setNodes(prev => [...prev, recreatedNode]);

                    // Helper to find pin type and label for an old pin id from original mappings
                    const findOriginalPinInfo = (oldPinId: string): {
                        type: 'input_pins' | 'output_pins' | 'next_pins' | 'trigger_pins' | null,
                        name: string | null
                    } => {
                        for (const type of ['input_pins', 'output_pins', 'next_pins', 'trigger_pins'] as const) {
                            const arr = (originalPinMappings as any)[type] || [];
                            const found = arr.find((p: any) => p.id === oldPinId);
                            if (found) return {type, name: found.name};
                        }
                        return {type: null, name: null};
                    };

                    const mapNewPinIdForRecreatedNode = (oldPinId?: string): string | undefined => {
                        if (!oldPinId) return undefined;
                        // Prefer explicit mapping for custom pins
                        if (pinIdMappings[oldPinId]) return pinIdMappings[oldPinId];
                        // Fallback by matching default pin name and type via createNode response
                        const info = findOriginalPinInfo(oldPinId);
                        if (info.type && info.name) {
                            const mapped = defaultPinNameToId[info.type]?.[info.name];
                            return mapped;
                        }
                        return undefined;
                    };

                    // Step 6: Restore connections with updated IDs
                    console.log(`Restoring connections for node ${action.node.id}:`, action.connections);

                    const validConnections = action.connections.filter(connection => {
                        // Check if source/target nodes exist (including the recreated node)
                        const sourceExists = nodes.some(node => node.id === connection.source) ||
                            connection.source === action.node.id;
                        const targetExists = nodes.some(node => node.id === connection.target) ||
                            connection.target === action.node.id;
                        return sourceExists && targetExists;
                    });

                    console.log(`Valid connections to restore:`, validConnections);

                    const restoredConnections = [];
                    for (let i = 0; i < validConnections.length; i++) {
                        const connection = validConnections[i];
                        try {
                            console.log(`Restoring connection ${i + 1}/${validConnections.length}: ${connection.id}`);

                            let sourceNodeId = connection.source;
                            let targetNodeId = connection.target;
                            let sourcePinId = (connection.data as any)?.serverData?.source_pin;
                            let destinationPinId = (connection.data as any)?.serverData?.destination_pin;

                            // Update node IDs if they were recreated
                            if (connection.source === action.node.id) {
                                sourceNodeId = createdNode.id;
                            }
                            if (connection.target === action.node.id) {
                                targetNodeId = createdNode.id;
                            }

                            // Update pin IDs if they were recreated or map by label/type fallback
                            if (connection.source === action.node.id) {
                                sourcePinId = mapNewPinIdForRecreatedNode(sourcePinId) || sourcePinId;
                            } else if (pinIdMappings[sourcePinId]) {
                                sourcePinId = pinIdMappings[sourcePinId];
                            }
                            if (connection.target === action.node.id) {
                                destinationPinId = mapNewPinIdForRecreatedNode(destinationPinId) || destinationPinId;
                            } else if (pinIdMappings[destinationPinId]) {
                                destinationPinId = pinIdMappings[destinationPinId];
                            }

                            // As a final fallback, if serverData is missing, derive from handles using original mapping indices
                            const parseHandle = (handle?: string): {
                                type: 'input_pins' | 'output_pins' | 'next_pins' | 'trigger_pins',
                                index: number
                            } | null => {
                                if (!handle) return null;
                                const [prefix, idxStr] = handle.split('-');
                                const index = Number(idxStr);
                                if (Number.isNaN(index)) return null;
                                if (prefix === 'input') return {type: 'input_pins', index};
                                if (prefix === 'output') return {type: 'output_pins', index};
                                if (prefix === 'out') return {type: 'next_pins', index};
                                if (prefix === 'start') return {type: 'trigger_pins', index};
                                return null;
                            };

                            if (!sourcePinId) {
                                const srcInfo = parseHandle(connection.sourceHandle);
                                if (srcInfo) {
                                    if (connection.source === action.node.id) {
                                        const name = (originalPinMappings as any)[srcInfo.type]?.[srcInfo.index]?.name;
                                        sourcePinId = (name && defaultPinNameToId[srcInfo.type]?.[name]) || sourcePinId;
                                    }
                                }
                            }
                            if (!destinationPinId) {
                                const dstInfo = parseHandle(connection.targetHandle);
                                if (dstInfo) {
                                    if (connection.target === action.node.id) {
                                        const name = (originalPinMappings as any)[dstInfo.type]?.[dstInfo.index]?.name;
                                        destinationPinId = (name && defaultPinNameToId[dstInfo.type]?.[name]) || destinationPinId;
                                    }
                                }
                            }

                            if (sourcePinId && destinationPinId) {
                                const newConnection = await workflowAPI.createConnection(
                                    workflowId,
                                    sourceNodeId,
                                    sourcePinId,
                                    targetNodeId,
                                    destinationPinId
                                );

                                // Create updated edge with new IDs
                                const updatedEdge = {
                                    ...connection,
                                    id: newConnection.id,
                                    source: sourceNodeId,
                                    target: targetNodeId,
                                    data: {
                                        ...connection.data,
                                        serverData: newConnection
                                    }
                                };
                                restoredConnections.push(updatedEdge);
                                console.log(`Successfully restored connection ${i + 1}: ${connection.id} -> ${newConnection.id}`);
                            } else {
                                console.warn(`Missing pin IDs in connection data for restoration (${i + 1}/${validConnections.length}):`, {
                                    connection: connection.id,
                                    sourcePinId,
                                    destinationPinId,
                                    pinIdMappings
                                });
                            }
                        } catch (error) {
                            console.error(`Failed to restore connection ${i + 1}/${validConnections.length} (${connection.id}):`, error);
                            // Continue with the next connection instead of stopping
                        }
                    }

                    if (restoredConnections.length > 0) {
                        setEdges(prev => [...prev, ...restoredConnections]);
                    }
                    break;

                case 'NODE_MOVE':
                    // Restore old position
                    setNodes(prev => prev.map(node =>
                        node.id === action.nodeId
                            ? {...node, position: action.oldPosition}
                            : node
                    ));
                    await workflowAPI.updateNodePosition(
                        workflowId,
                        action.nodeId,
                        nodes.find(n => n.id === action.nodeId)?.data?.label || '',
                        action.oldPosition.x,
                        action.oldPosition.y
                    );
                    break;

                case 'PIN_CREATE':
                    // Remove pin from node state
                    setNodes(prev => prev.map(node => {
                        if (node.id === action.nodeId) {
                            const pinKey = action.pinType === 'input' ? 'inputPins' :
                                action.pinType === 'output' ? 'outputPins' : 'outPins';
                            const pinMappingKey = action.pinType === 'input' ? 'input_pins' :
                                action.pinType === 'output' ? 'output_pins' : 'next_pins';

                            return {
                                ...node,
                                data: {
                                    ...node.data,
                                    [pinKey]: (node.data as any)[pinKey]?.filter((pin: any) => pin.id !== action.pin.id) || [],
                                    pinMappings: {
                                        ...(node.data as any).pinMappings,
                                        [pinMappingKey]: (node.data as any).pinMappings[pinMappingKey]?.filter((pin: any) => pin.id !== action.pin.id) || []
                                    }
                                }
                            };
                        }
                        return node;
                    }));
                    await workflowAPI.deletePin(workflowId, action.nodeId, action.pinType as any, action.pin.id);
                    break;

                case 'PIN_DELETE':
                    // Step 1: Recreate the pin via API to get new ID
                    let createdPin;
                    try {
                        if (action.pinType === 'input') {
                            createdPin = await workflowAPI.createInputPin(workflowId, action.nodeId, action.pin.name);
                        } else if (action.pinType === 'output') {
                            createdPin = await workflowAPI.createOutputPin(workflowId, action.nodeId, action.pin.name);
                        } else if (action.pinType === 'next') {
                            createdPin = await workflowAPI.createNextPin(workflowId, action.nodeId, action.pin.name);
                        } else {
                            console.warn('Unknown pin type for recreation:', action.pinType);
                            break;
                        }
                    } catch (error) {
                        console.error('Failed to recreate pin:', error);
                        break;
                    }

                    // Step 2: Update node state with new pin ID
                    setNodes(prev => prev.map(node => {
                        if (node.id === action.nodeId) {
                            const pinKey = action.pinType === 'input' ? 'inputPins' :
                                action.pinType === 'output' ? 'outputPins' : 'outPins';
                            const pinMappingKey = action.pinType === 'input' ? 'input_pins' :
                                action.pinType === 'output' ? 'output_pins' : 'next_pins';

                            const recreatedPin = {
                                ...action.pin,
                                id: createdPin.id // Use the new ID from API
                            };

                            return {
                                ...node,
                                data: {
                                    ...node.data,
                                    [pinKey]: [...((node.data as any)[pinKey] || []), recreatedPin],
                                    pinMappings: {
                                        ...(node.data as any).pinMappings,
                                        [pinMappingKey]: [...((node.data as any).pinMappings[pinMappingKey] || []), recreatedPin]
                                    }
                                }
                            };
                        }
                        return node;
                    }));

                    // Step 3: Restore affected connections with updated pin IDs
                    const validPinConnections = action.connections.filter(connection => {
                        const sourceExists = nodes.some(node => node.id === connection.source);
                        const targetExists = nodes.some(node => node.id === connection.target);
                        return sourceExists && targetExists;
                    });

                    const restoredPinConnections = [];
                    for (const connection of validPinConnections) {
                        try {
                            let sourcePinId = (connection.data as any)?.serverData?.source_pin;
                            let destinationPinId = (connection.data as any)?.serverData?.destination_pin;

                            // Update pin ID if this connection was using the recreated pin
                            if (sourcePinId === action.pin.id) {
                                sourcePinId = createdPin.id;
                            }
                            if (destinationPinId === action.pin.id) {
                                destinationPinId = createdPin.id;
                            }

                            if (sourcePinId && destinationPinId) {
                                const newConnection = await workflowAPI.createConnection(
                                    workflowId,
                                    connection.source,
                                    sourcePinId,
                                    connection.target,
                                    destinationPinId
                                );

                                // Create updated edge with new connection ID
                                const updatedEdge = {
                                    ...connection,
                                    id: newConnection.id,
                                    data: {
                                        ...connection.data,
                                        serverData: newConnection
                                    }
                                };
                                restoredPinConnections.push(updatedEdge);
                            } else {
                                console.warn('Missing pin IDs in connection data for pin restoration:', connection);
                            }
                        } catch (error) {
                            console.warn('Failed to restore connection for pin:', connection, error);
                        }
                    }

                    if (restoredPinConnections.length > 0) {
                        setEdges(prev => [...prev, ...restoredPinConnections]);
                    }
                    break;

                case 'CONNECTION_CREATE':
                    // Remove edge from state
                    setEdges(prev => prev.filter(edge => edge.id !== action.edge.id));

                    // Use the actual pin IDs from server data instead of handle names
                    const sourcePinId = (action.edge.data as any)?.serverData?.source_pin;
                    const destinationPinId = (action.edge.data as any)?.serverData?.destination_pin;

                    if (sourcePinId && destinationPinId) {
                        await workflowAPI.deleteConnection(
                            workflowId,
                            sourcePinId,
                            destinationPinId
                        );
                    } else {
                        console.warn('Missing pin IDs in edge server data for undo:', action.edge);
                    }
                    break;

                case 'CONNECTION_DELETE':
                    // Step 1: Recreate the connection via API to get new ID
                    const undoSourcePinId = (action.edge.data as any)?.serverData?.source_pin;
                    const undoDestinationPinId = (action.edge.data as any)?.serverData?.destination_pin;

                    if (undoSourcePinId && undoDestinationPinId) {
                        try {
                            const newConnection = await workflowAPI.createConnection(
                                workflowId,
                                action.edge.source,
                                undoSourcePinId,
                                action.edge.target,
                                undoDestinationPinId
                            );

                            // Step 2: Create updated edge with new connection ID
                            const updatedEdge = {
                                ...action.edge,
                                id: newConnection.id,
                                data: {
                                    ...action.edge.data,
                                    serverData: newConnection
                                }
                            };

                            // Step 3: Re-add edge to state with new ID
                            setEdges(prev => [...prev, updatedEdge]);
                        } catch (error) {
                            console.error('Failed to recreate connection:', error);
                        }
                    } else {
                        console.warn('Missing pin IDs in edge server data for undo:', action.edge);
                    }
                    break;

                case 'NODE_UPDATE':
                    // Restore old data
                    setNodes(prev => prev.map(node =>
                        node.id === action.nodeId
                            ? {...node, data: action.oldData}
                            : node
                    ));
                    await workflowAPI.updateNode(workflowId, {
                        id: action.nodeId,
                        ...action.oldData
                    });
                    break;

                default:
                    console.warn('Unknown action type for undo:', action);
            }
        } catch (error) {
            console.error('Error executing undo operation:', error);
            throw error;
        }
    }, [workflowId, nodes, setNodes, setEdges, workflowAPI]);

    // Execute redo operation for a specific action
    const executeRedo = useCallback(async (action: ActionType): Promise<void> => {
        try {
            switch (action.type) {
                case 'NODE_CREATE':
                    // Re-create the node in state and API
                    setNodes(prev => [...prev, action.node]);
                    // Note: Node was already created via API, so we don't need to call createNode again
                    break;

                case 'BULK_NODE_CREATE':
                    // Re-create all nodes in state and API
                    setNodes(prev => [...prev, ...action.nodes]);
                    setEdges(prev => [...prev, ...action.connections]);
                    // Note: Nodes were already created via API, so we don't need to call createNode again
                    break;

                case 'BULK_NODE_CUT_PASTE':
                    // Handle cut/paste redo - delete restored original nodes and recreate pasted nodes
                    // Step 1: Delete the restored original nodes
                    const originalNodeIdsToDelete = (action as any).recreatedNodeIds || action.originalNodeIds;
                    for (const nodeIdToDelete of originalNodeIdsToDelete) {
                        try {
                            setNodes(prev => prev.filter(node => node.id !== nodeIdToDelete));
                            await workflowAPI.deleteNode(workflowId, nodeIdToDelete);
                        } catch (error) {
                            console.error(`Failed to delete restored original node ${nodeIdToDelete}:`, error);
                        }
                    }

                    // Step 2: Remove connections to/from original nodes
                    setEdges(prev => prev.filter(edge =>
                        !originalNodeIdsToDelete.includes(edge.source) && !originalNodeIdsToDelete.includes(edge.target)
                    ));

                    // Step 3: Recreate the pasted nodes
                    setNodes(prev => [...prev, ...action.newNodes]);
                    setEdges(prev => [...prev, ...action.newConnections]);
                    break;

                case 'BULK_NODE_DELETE': {
                    // Handle bulk node deletion redo - delete all recreated nodes
                    const nodeIdsToDelete = (action as any).recreatedNodeIds || action.nodeIds;

                    for (const nodeIdToDelete of nodeIdsToDelete) {
                        // Delete the node from state and API
                        setNodes(prev => prev.filter(node => node.id !== nodeIdToDelete));
                        await workflowAPI.deleteNode(workflowId, nodeIdToDelete);
                    }

                    // Remove any connections to/from these nodes from state
                    setEdges(prev => prev.filter(edge =>
                        !nodeIdsToDelete.includes(edge.source) && !nodeIdsToDelete.includes(edge.target)
                    ));
                    break;
                }

                case 'NODE_DELETE': {
                    // If the node was recreated during UNDO, delete that recreated node now
                    const nodeIdToDelete = (action as any).recreatedNodeId || action.nodeId;

                    if (!(action as any).recreatedNodeId) {
                        // Only attempt per-connection deletion if we're deleting the original node
                        const connectionsToDelete = action.connections || [];
                        for (const connection of connectionsToDelete) {
                            try {
                                const sourcePinId = (connection.data as any)?.serverData?.source_pin;
                                const destinationPinId = (connection.data as any)?.serverData?.destination_pin;

                                if (sourcePinId && destinationPinId) {
                                    await workflowAPI.deleteConnection(
                                        workflowId,
                                        sourcePinId,
                                        destinationPinId
                                    );
                                } else {
                                    console.warn('Missing pin IDs in connection data for deletion:', connection);
                                }
                            } catch (error) {
                                console.warn('Failed to delete connection:', connection, error);
                            }
                        }
                    }

                    // Delete the node from state and API
                    setNodes(prev => prev.filter(node => node.id !== nodeIdToDelete));
                    await workflowAPI.deleteNode(workflowId, nodeIdToDelete);

                    // Remove any connections to/from this node from state
                    setEdges(prev => prev.filter(edge =>
                        edge.source !== nodeIdToDelete && edge.target !== nodeIdToDelete
                    ));
                    break;
                }

                case 'NODE_MOVE':
                    // Apply new position
                    setNodes(prev => prev.map(node =>
                        node.id === action.nodeId
                            ? {...node, position: action.newPosition}
                            : node
                    ));
                    await workflowAPI.updateNodePosition(
                        workflowId,
                        action.nodeId,
                        nodes.find(n => n.id === action.nodeId)?.data?.label || '',
                        action.newPosition.x,
                        action.newPosition.y
                    );
                    break;

                case 'PIN_CREATE':
                    // Re-add pin to node state
                    setNodes(prev => prev.map(node => {
                        if (node.id === action.nodeId) {
                            const pinKey = action.pinType === 'input' ? 'inputPins' :
                                action.pinType === 'output' ? 'outputPins' : 'outPins';
                            const pinMappingKey = action.pinType === 'input' ? 'input_pins' :
                                action.pinType === 'output' ? 'output_pins' : 'next_pins';

                            return {
                                ...node,
                                data: {
                                    ...node.data,
                                    [pinKey]: [...((node.data as any)[pinKey] || []), action.pin],
                                    pinMappings: {
                                        ...(node.data as any).pinMappings,
                                        [pinMappingKey]: [...((node.data as any).pinMappings[pinMappingKey] || []), action.pin]
                                    }
                                }
                            };
                        }
                        return node;
                    }));
                    break;

                case 'PIN_DELETE':
                    // Remove pin from node state
                    setNodes(prev => prev.map(node => {
                        if (node.id === action.nodeId) {
                            const pinKey = action.pinType === 'input' ? 'inputPins' :
                                action.pinType === 'output' ? 'outputPins' : 'outPins';
                            const pinMappingKey = action.pinType === 'input' ? 'input_pins' :
                                action.pinType === 'output' ? 'output_pins' : 'next_pins';

                            return {
                                ...node,
                                data: {
                                    ...node.data,
                                    [pinKey]: (node.data as any)[pinKey]?.filter((pin: any) => pin.id !== action.pin.id) || [],
                                    pinMappings: {
                                        ...(node.data as any).pinMappings,
                                        [pinMappingKey]: (node.data as any).pinMappings[pinMappingKey]?.filter((pin: any) => pin.id !== action.pin.id) || []
                                    }
                                }
                            };
                        }
                        return node;
                    }));
                    await workflowAPI.deletePin(workflowId, action.nodeId, action.pinType as any, action.pin.id);

                    // Remove affected connections
                    setEdges(prev => prev.filter(edge =>
                        !action.connections.some(conn => conn.id === edge.id)
                    ));
                    break;

                case 'CONNECTION_CREATE':
                    // Re-add edge to state
                    setEdges(prev => [...prev, action.edge]);

                    // Use the actual pin IDs from server data instead of handle names
                    const redoCreateSourcePinId = (action.edge.data as any)?.serverData?.source_pin;
                    const redoCreateDestinationPinId = (action.edge.data as any)?.serverData?.destination_pin;

                    if (redoCreateSourcePinId && redoCreateDestinationPinId) {
                        await workflowAPI.createConnection(
                            workflowId,
                            action.edge.source,
                            redoCreateSourcePinId,
                            action.edge.target,
                            redoCreateDestinationPinId
                        );
                    } else {
                        console.warn('Missing pin IDs in edge server data for redo:', action.edge);
                    }
                    break;

                case 'CONNECTION_DELETE':
                    // Remove edge from state
                    setEdges(prev => prev.filter(edge => edge.id !== action.edge.id));

                    // Use the actual pin IDs from server data instead of handle names
                    const redoSourcePinId = (action.edge.data as any)?.serverData?.source_pin;
                    const redoDestinationPinId = (action.edge.data as any)?.serverData?.destination_pin;

                    if (redoSourcePinId && redoDestinationPinId) {
                        await workflowAPI.deleteConnection(
                            workflowId,
                            redoSourcePinId,
                            redoDestinationPinId
                        );
                    } else {
                        console.warn('Missing pin IDs in edge server data for redo:', action.edge);
                    }
                    break;

                case 'NODE_UPDATE':
                    // Apply new data
                    setNodes(prev => prev.map(node =>
                        node.id === action.nodeId
                            ? {...node, data: action.newData}
                            : node
                    ));
                    await workflowAPI.updateNode(workflowId, {
                        id: action.nodeId,
                        ...action.newData
                    });
                    break;

                default:
                    console.warn('Unknown action type for redo:', action);
            }
        } catch (error) {
            console.error('Error executing redo operation:', error);
            throw error;
        }
    }, [workflowId, nodes, setNodes, setEdges, workflowAPI]);

    // Helper function to get the affected node ID from an action
    const getAffectedNodeId = useCallback((action: ActionType): string | null => {
        switch (action.type) {
            case 'NODE_CREATE':
            case 'NODE_DELETE':
            case 'NODE_MOVE':
            case 'NODE_UPDATE':
                return action.nodeId;
            case 'BULK_NODE_CREATE':
            case 'BULK_NODE_DELETE':
                // For bulk operations, return the first node ID for visual feedback
                return action.nodeIds?.[0] || null;
            case 'BULK_NODE_CUT_PASTE':
                // For cut/paste operations, return the first new node ID for visual feedback
                return action.newNodeIds?.[0] || null;
            case 'PIN_CREATE':
            case 'PIN_DELETE':
                return action.nodeId;
            case 'CONNECTION_CREATE':
            case 'CONNECTION_DELETE':
                // For connections, return the source node ID for visual feedback
                return action.connection.source;
            default:
                return null;
        }
    }, []);

    // Undo the last action
    const undo = useCallback(async (): Promise<string | null> => {
        if (past.length === 0 || isProcessing || !isInitialized || isDisabled) return null;

        setIsProcessing(true);
        try {
            const action = past[past.length - 1];
            await executeUndo(action);

            setPast(prev => prev.slice(0, -1));
            setFuture(prev => [...prev, action]);

            // Return the affected node ID for visual feedback
            return getAffectedNodeId(action);
        } catch (error) {
            console.error('Undo operation failed:', error);
            // Don't update history state on error
            return null;
        } finally {
            setIsProcessing(false);
        }
    }, [past, isProcessing, isInitialized, isDisabled, executeUndo]);

    // Redo the last undone action
    const redo = useCallback(async (): Promise<string | null> => {
        if (future.length === 0 || isProcessing || !isInitialized || isDisabled) return null;

        setIsProcessing(true);
        try {
            const action = future[future.length - 1];
            await executeRedo(action);

            setFuture(prev => prev.slice(0, -1));
            setPast(prev => [...prev, action]);

            // Return the affected node ID for visual feedback
            return getAffectedNodeId(action);
        } catch (error) {
            console.error('Redo operation failed:', error);
            // Don't update history state on error
            return null;
        } finally {
            setIsProcessing(false);
        }
    }, [future, isProcessing, isInitialized, isDisabled, executeRedo]);

    // Clear all history
    const clearHistory = useCallback(async () => {
        if (isDisabled) return;

        try {
            await provider.clearHistory(workflowId);
            setPast([]);
            setFuture([]);
        } catch (error) {
            console.error('Failed to clear history:', error);
            // Still clear local state even if provider fails
            setPast([]);
            setFuture([]);
        }
    }, [workflowId, provider, isDisabled]);

    // Clean up history by removing operations related to deleted items
    const cleanupHistoryForDeletedItem = useCallback((itemType: 'node' | 'pin' | 'connection', itemId: string) => {
        if (isDisabled || !isInitialized) return;
        // Defer cleanup so it runs after the delete action is recorded in history
        setPendingCleanup(prev => [...prev, {type: itemType, id: itemId}]);
    }, [isDisabled, isInitialized]);

    // Clean up history for multiple deleted items at once
    const cleanupHistoryForDeletedItems = useCallback((deletions: Array<{
        type: 'node' | 'pin' | 'connection',
        id: string
    }>) => {
        if (isDisabled || !isInitialized || deletions.length === 0) return;
        // Defer cleanup so it runs after related actions are recorded
        setPendingCleanup(prev => [...prev, ...deletions]);
    }, [isDisabled, isInitialized]);

    // Process pending cleanup requests whenever history updates
    useEffect(() => {
        if (isDisabled || !isInitialized || pendingCleanup.length === 0) return;

        const deletions = pendingCleanup;
        setPendingCleanup([]);

        console.log(`Processing cleanup for ${deletions.length} item(s)`, deletions);

        // Build a set of indexes for the latest delete action per item so we can PRESERVE them for undo
        const preservedIndexes = new Set<number>();
        for (const deletion of deletions) {
            for (let i = past.length - 1; i >= 0; i--) {
                const a = past[i];
                if (deletion.type === 'node' && a.type === 'NODE_DELETE' && a.nodeId === deletion.id) {
                    preservedIndexes.add(i);
                    break;
                }
                if (deletion.type === 'pin' && a.type === 'PIN_DELETE' && a.pin.id === deletion.id) {
                    preservedIndexes.add(i);
                    break;
                }
                if (deletion.type === 'connection' && a.type === 'CONNECTION_DELETE' && a.edge.id === deletion.id) {
                    preservedIndexes.add(i);
                    break;
                }
            }
        }

        const cleanupAction = (action: ActionType): boolean => {
            for (const deletion of deletions) {
                switch (action.type) {
                    case 'NODE_CREATE':
                    case 'NODE_DELETE':
                    case 'NODE_MOVE':
                    case 'NODE_UPDATE':
                        if (action.nodeId === deletion.id) return false;

                    case 'PIN_CREATE':
                    case 'PIN_DELETE':
                        if (action.nodeId === deletion.id) return false; // Remove if node was deleted
                        if (deletion.type === 'pin' && (action as any).pin?.id === deletion.id) return false; // Remove if pin was deleted
                        break;

                    case 'CONNECTION_CREATE':
                    case 'CONNECTION_DELETE':
                        if (deletion.type === 'connection' && (action as any).edge?.id === deletion.id) return false; // Remove if connection was deleted
                        if (deletion.type === 'node' && ((action as any).edge?.source === deletion.id || (action as any).edge?.target === deletion.id)) return false; // Remove if node was deleted
                        if (deletion.type === 'pin') {
                            // Check if connection uses the deleted pin
                            const sourcePinId = ((action as any).edge?.data as any)?.serverData?.source_pin;
                            const destinationPinId = ((action as any).edge?.data as any)?.serverData?.destination_pin;
                            if (sourcePinId === deletion.id || destinationPinId === deletion.id) return false;
                        }
                        break;
                }
            }
            return true;
        };

        // Filter out actions related to any of the deleted items, but PRESERVE the most recent delete actions
        const cleanedPast = past.filter((action, index) => {
            if (preservedIndexes.has(index)) return true; // keep the latest delete action per item
            return cleanupAction(action);
        });
        const cleanedFuture = future.filter(cleanupAction);

        if (cleanedPast.length !== past.length || cleanedFuture.length !== future.length) {
            console.log(`Removed ${past.length - cleanedPast.length} past actions and ${future.length - cleanedFuture.length} future actions`);
            setPast(cleanedPast);
            setFuture(cleanedFuture);
        }
    }, [pendingCleanup, past, future, isDisabled, isInitialized]);

    return {
        recordAction,
        undo,
        redo,
        canUndo: !isDisabled && past.length > 0 && !isProcessing && isInitialized,
        canRedo: !isDisabled && future.length > 0 && !isProcessing && isInitialized,
        clearHistory,
        cleanupHistoryForDeletedItem,
        cleanupHistoryForDeletedItems,
        isProcessing,
        historyStats: {
            pastCount: past.length,
            futureCount: future.length
        }
    };
};
