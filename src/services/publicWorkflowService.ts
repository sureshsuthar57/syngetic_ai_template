import { usePublicApiService } from './usePublicApiService';
import { useMemo } from 'react';
import { ApiConnection, ApiNodeType, ApiWorkflowNode } from '@/types/workflow';

// Interface for API response workflow
export interface ApiWorkflow {
    _attachments: string;
    _etag: string;
    _rid: string;
    _self: string;
    _ts: number;
    description: string;
    id: string;
    name: string;
    type: string;
    workflow_id: string;
}

// Interface for combined workflow structure
export interface CombinedWorkflow {
    id: string;
    name: string;
    description: string;
    status: "active" | "paused";
    triggers: number;
    actions: number;
    lastRun: string;
    success_rate: string;
    isApiWorkflow: boolean;
    originalApiWorkflow?: ApiWorkflow;
}

// Public Workflow API service using the public API service structure
export const usePublicWorkflowAPI = (username?: string) => {
    const { get, post, put, delete: deleteMethod } = usePublicApiService(username);

    // Return a stable object to prevent unnecessary re-renders
    return useMemo(() => ({
        // Get workflows for a specific agent
        async getAgentWorkflows(agentId: string): Promise<ApiWorkflow[]> {
            try {
                const response = await get<ApiWorkflow[]>(`/agent/${agentId}/workflows`);
                return response.data;
            } catch (error) {
                console.error('Error fetching agent workflows:', error);
                throw error;
            }
        },

        // Get node types
        async loadNodeTypes(): Promise<ApiNodeType[]> {
            try {
                console.log('Fetching node types from API');
                const response = await get<ApiNodeType[]>('/workflow/node/types');
                return response.data;
            } catch (error) {
                console.error('Failed to load node types', error);
                // Return empty array as fallback for public access
                console.warn('Node types not available for public access, using empty array');
                return [];
            }
        },

        // Load workflow by ID - includes node types, nodes, and connections
        async loadWorkflowById(workflowId: string): Promise<{
            nodeTypes: ApiNodeType[];
            workflowNodes: ApiWorkflowNode[];
            connections: ApiConnection[];
        }> {
            try {
                console.log('Loading workflow:', workflowId);

                // Step 1: Load available node types (from cache or API)
                const nodeTypes = await this.loadNodeTypes();

                // Step 2: Load workflow nodes
                const nodesRes = await get<ApiWorkflowNode[]>(`/workflow/${workflowId}/nodes`);
                const workflowNodes = nodesRes.data;
                console.log('Workflow nodes loaded:', workflowNodes);

                // Step 3: Load workflow connections
                const connectionsRes = await get<ApiConnection[]>(`/workflow/${workflowId}/connections`);
                const connections = connectionsRes.data;
                console.log('Workflow connections loaded:', connections);

                return { nodeTypes, workflowNodes, connections };
            } catch (error) {
                console.error('Failed to load workflow', error);
                // Return empty workflow as fallback for public access
                console.warn('Workflow not available for public access, using empty workflow');
                return {
                    nodeTypes: [],
                    workflowNodes: [],
                    connections: []
                };
            }
        },

        // Save workflow (nodes and connections)
        async saveWorkflow(workflowId: string, nodes: any[], edges: any[]): Promise<any> {
            try {
                // Transform nodes and edges to API format
                const workflowData = {
                    nodes: nodes.map(node => ({
                        id: node.id,
                        label: node.data.label || '',
                        nodeType: node.type || node.data.nodeType,
                        nodeData: {
                            x: node.position.x,
                            y: node.position.y
                        },
                        pins: node.data.pinMappings || {
                            input_pins: [],
                            output_pins: [],
                            next_pins: [],
                            trigger_pins: []
                        },
                        configuration: node.data.configuration || {},
                        workflow_id: workflowId
                    })),
                    connections: edges.map(edge => ({
                        id: edge.id,
                        source_node: edge.source,
                        destination_node: edge.target,
                        source_pin: edge.sourceHandle || '',
                        destination_pin: edge.targetHandle || '',
                        workflow_id: workflowId
                    }))
                };

                const response = await put<any, typeof workflowData>(
                    `/workflow/${workflowId}`,
                    workflowData
                );
                return response.data;
            } catch (error) {
                console.error('Error saving workflow:', error);
                // For public access, just log the error and return success
                console.warn('Workflow save not available for public access, changes not persisted');
                return { success: true, message: 'Changes not persisted in public mode' };
            }
        },

        // Create workflow
        async createWorkflow(agentId: string, workflowData: { name: string; description: string }): Promise<void> {
            try {
                await post(`/agent/${agentId}/workflow`, workflowData);
            } catch (error) {
                console.error('Failed to create workflow', error);
                console.warn('Workflow creation not available for public access');
                throw new Error('Workflow creation not available for public access');
            }
        },

        // Update workflow details
        async updateWorkflowDetails(workflowId: string, details: { name: string; description: string }): Promise<void> {
            try {
                await put(`/workflow/${workflowId}`, details);
            } catch (error) {
                console.error('Failed to update workflow details', error);
                throw error;
            }
        },

        // Delete workflow
        async deleteWorkflow(agentId: string, workflowId: string): Promise<void> {
            try {
                await deleteMethod(`/agent/${agentId}/workflow/${workflowId}`);
            } catch (error) {
                console.error('Failed to delete workflow', error);
                throw error;
            }
        },

        // Toggle workflow status
        // async toggleWorkflowStatus(workflowId: string, status: 'active' | 'paused'): Promise<void> {
        //     try {
        //         await put(`/workflow/${workflowId}/status`, { status });
        //     } catch (error) {
        //         console.error('Failed to toggle workflow status', error);
        //         throw error;
        //     }
        // },

        // Export workflow
        async exportWorkflow(workflowId: string): Promise<any> {
            try {
                const response = await get(`/workflow/${workflowId}/export`);
                return response.data;
            } catch (error) {
                console.error('Failed to export workflow', error);
                throw error;
            }
        },

        // Import workflow
        async importWorkflow(agentId: string, workflowData: any): Promise<void> {
            try {
                await post(`/agent/${agentId}/workflow/import`, workflowData);
            } catch (error) {
                console.error('Failed to import workflow', error);
                throw error;
            }
        },

        // Clear node types cache
        clearNodeTypesCache(): void {
            localStorage.removeItem('workflow_node_types');
            localStorage.removeItem('workflow_node_types_timestamp');
        },

        // Update a workflow node
        async updateNode(workflowId: string, nodeData: Partial<ApiWorkflowNode>): Promise<any> {
            try {
                const response = await put<any, Partial<ApiWorkflowNode>>(
                    `/workflow/${workflowId}/node`,
                    nodeData
                );
                return response.data;
            } catch (error) {
                console.error('Error updating node:', error);
                throw error;
            }
        },

        // Create a new workflow node
        async createNode(workflowId: string, nodeType: string): Promise<any> {
            try {
                const response = await post<any, {}>(
                    `/workflow/${workflowId}/node?type=${encodeURIComponent(nodeType)}`,
                    {}
                );
                return response.data;
            } catch (error) {
                console.error('Failed to create node:', error);
                throw error;
            }
        },

        // Update node position
        async updateNodePosition(workflowId: string, nodeId: string, label: string, x: number, y: number): Promise<any> {
            try {
                const response = await put<any, {
                    id: string;
                    workflow_id: string;
                    label: string;
                    nodeData: { x: number; y: number };
                }>(
                    `/workflow/${workflowId}/node`,
                    {
                        id: nodeId,
                        workflow_id: workflowId,
                        label: label,
                        nodeData: { x, y }
                    }
                );
                return response.data;
            } catch (error) {
                console.error('Failed to update node position:', error);
                throw error;
            }
        },

        // Create a connection between nodes
        async createConnection(workflowId: string, sourceNode: string, targetNode: string, sourcePin: string, targetPin: string): Promise<any> {
            try {
                const response = await post<any, {
                    workflow_id: string;
                    source_node: string;
                    destination_node: string;
                    source_pin: string;
                    destination_pin: string;
                }>(
                    `/workflow/${workflowId}/connection`,
                    {
                        workflow_id: workflowId,
                        source_node: sourceNode,
                        destination_node: targetNode,
                        source_pin: sourcePin,
                        destination_pin: targetPin
                    }
                );
                return response.data;
            } catch (error) {
                console.error('Failed to create connection:', error);
                throw error;
            }
        },

        // Delete a connection
        async deleteConnection(workflowId: string, connectionId: string): Promise<any> {
            try {
                const response = await deleteMethod(`/workflow/${workflowId}/connection/${connectionId}`);
                return response.data;
            } catch (error) {
                console.error('Failed to delete connection:', error);
                throw error;
            }
        },

        // Delete a node
        async deleteNode(workflowId: string, nodeId: string): Promise<any> {
            try {
                const response = await deleteMethod(`/workflow/${workflowId}/node/${nodeId}`);
                return response.data;
            } catch (error) {
                console.error('Failed to delete node:', error);
                throw error;
            }
        },

        // Convert API workflow to combined workflow
        convertApiWorkflowToCombinedWorkflow(apiWorkflow: ApiWorkflow): CombinedWorkflow {
            return {
                id: apiWorkflow.workflow_id,
                name: apiWorkflow.name,
                description: apiWorkflow.description || '',
                status: 'active' as const, // Default status
                triggers: 0, // Default values
                actions: 0,
                lastRun: 'Never',
                success_rate: '0%',
                isApiWorkflow: true,
                originalApiWorkflow: apiWorkflow
            };
        },

        // Create a new input pin for a node
        async createInputPin(workflowId: string, nodeId: string, pinName: string, editable: boolean = true): Promise<any> {
            try {
                const response = await post<any, { name: string; editable: boolean }>(
                    `/workflow/${workflowId}/${nodeId}/input_pins`,
                    { name: pinName, editable }
                );
                return response.data;
            } catch (error) {
                console.error('Failed to create input pin:', error);
                throw error;
            }
        },

        // Create a new output pin for a node
        async createOutputPin(workflowId: string, nodeId: string, pinName: string, editable: boolean = true): Promise<any> {
            try {
                const response = await post<any, { name: string; editable: boolean }>(
                    `/workflow/${workflowId}/${nodeId}/output_pins`,
                    { name: pinName, editable }
                );
                return response.data;
            } catch (error) {
                console.error('Failed to create output pin:', error);
                throw error;
            }
        },

        // Create a new next pin for a node
        async createNextPin(workflowId: string, nodeId: string, pinName: string, editable: boolean = true): Promise<any> {
            try {
                const response = await post<any, { name: string; editable: boolean }>(
                    `/workflow/${workflowId}/${nodeId}/next_pins`,
                    { name: pinName, editable }
                );
                return response.data;
            } catch (error) {
                console.error('Failed to create next pin:', error);
                throw error;
            }
        },

        // Delete a pin from a node
        async deletePin(workflowId: string, nodeId: string, pinType: 'input_pins' | 'output_pins' | 'next_pins', pinId: string): Promise<void> {
            try {
                await deleteMethod(`/workflow/${workflowId}/${nodeId}/${pinType}/${pinId}`);
            } catch (error) {
                console.error('Failed to delete pin:', error);
                throw error;
            }
        },

        // Update a pin name
        async updatePin(workflowId: string, nodeId: string, pinType: 'input_pins' | 'output_pins' | 'next_pins', pinId: string, pinName: string, editable: boolean = true): Promise<any> {
            try {
                const response = await put<any, { editable: boolean; id: string; name: string }>(
                    `/workflow/${workflowId}/${nodeId}/${pinType}`,
                    {
                        editable,
                        id: pinId,
                        name: pinName
                    }
                );
                return response.data;
            } catch (error) {
                console.error('Failed to update pin:', error);
                throw error;
            }
        },

        // Start debug session for a workflow
        async startDebug(workflowId: string, agentId: string): Promise<any> {
            try {
                const response = await post<any, {}>(
                    `/workflow/${workflowId}/debug?agent_id=${agentId}`,
                    {}
                );
                return response.data;
            } catch (error) {
                console.error('Failed to start debug session:', error);
                throw error;
            }
        },

        // Execute next debug step
        async nextDebugStep(workflowId: string, stateId: string, agentId: string): Promise<any> {
            try {
                const response = await post<any, {}>(
                    `/workflow/${workflowId}/debug/${stateId}?agent_id=${agentId}`,
                    {}
                );
                return response.data;
            } catch (error) {
                console.error('Failed to execute next debug step:', error);
                throw error;
            }
        },

        // Toggle workflow status
        async toggleWorkflowStatus(workflowId: string, status: 'active' | 'paused'): Promise<void> {
            try {
                // TODO: Implement actual API call when endpoint is available
                console.log('Toggling workflow status:', workflowId, status);
            } catch (error) {
                console.error('Error toggling workflow status:', error);
                throw error;
            }
        },

        // Undo/Redo history management (for future backend support)
        async saveUndoRedoHistory(workflowId: string, history: { past: any[]; future: any[] }): Promise<any> {
            try {
                const response = await post<any, typeof history>(
                    `/workflow/${workflowId}/undo-redo/history`,
                    history
                );
                return response.data;
            } catch (error) {
                console.error('Error saving undo/redo history:', error);
                throw error;
            }
        },

        async loadUndoRedoHistory(workflowId: string): Promise<any> {
            try {
                const response = await get<any>(`/workflow/${workflowId}/undo-redo/history`);
                return response.data;
            } catch (error) {
                console.error('Error loading undo/redo history:', error);
                throw error;
            }
        },

        async clearUndoRedoHistory(workflowId: string): Promise<void> {
            try {
                await deleteMethod(`/workflow/${workflowId}/undo-redo/history`);
            } catch (error) {
                console.error('Error clearing undo/redo history:', error);
                throw error;
            }
        },

        // Copy nodes from one workflow to another
        async copyNodes(payload: {
            source_workflow_id: string;
            destination_workflow_id: string;
            type: 'copy' | 'cut';
            node_ids: string[];
        }): Promise<any> {
            try {
                const response = await post<any, typeof payload>('/workflow/copy-nodes', payload);
                return response.data;
            } catch (error) {
                console.error('Error copying nodes:', error);
                throw error;
            }
        }
    }), [get, post, put, deleteMethod]);
};
