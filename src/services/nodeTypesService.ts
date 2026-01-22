import { useApiService } from './useApiService';
import { useMemo } from 'react';

// Node type interfaces based on your API structure
export interface NodePin {
    name: string;
}

export interface NodeField {
    id: string;
    label: string;
    type: 'SingleLine' | 'Text' | 'SingleSelect';
    width: string;
    options?: string[];
}

export interface NodePins {
    input_pins: NodePin[];
    next_pins: NodePin[];
    output_pins: NodePin[];
    trigger_pins: NodePin[];
}

export interface NodeTypeDefinition {
    id: string;
    name: string;
    description: string;
    module: string;
    fields: NodeField[];
    pins: NodePins;
}

// Node type service using the API structure
export const useNodeTypesAPI = () => {
    const { get } = useApiService();

    const nodeTypesAPI = useMemo(() => ({
        // Get all available node types
        async getNodeTypes(): Promise<NodeTypeDefinition[]> {
            try {
                const response = await get<NodeTypeDefinition[]>('/workflow/node/types');
                return response.data;
            } catch (error) {
                console.error('Error fetching node types:', error);
                throw error;
            }
        },

        // Convert API node type to React Flow node
        convertToReactFlowNode(nodeType: NodeTypeDefinition, position: { x: number; y: number }) {
            return {
                id: `${nodeType.id}-${Date.now()}`,
                type: nodeType.id.toLowerCase(),
                position,
                data: {
                    label: nodeType.name,
                    description: nodeType.description,
                    nodeType: nodeType,
                    fields: nodeType.fields.reduce((acc, field) => {
                        acc[field.id] = '';
                        return acc;
                    }, {} as Record<string, any>)
                }
            };
        }
    }), [get]);

    return nodeTypesAPI;
};