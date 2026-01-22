import { memo } from 'react';
import { NodeProps } from '@xyflow/react';
import DynamicNode from './DynamicNode';
import { NodeTypeDefinition } from '@/services/nodeTypeService';

export interface NodeFactoryData extends Record<string, unknown> {
    nodeTypeId: string;
    label?: string;
    description?: string;
    fields?: Record<string, any>;
    isConfiguring?: boolean;
}

export interface NodeFactoryProps extends NodeProps {
    data: NodeFactoryData;
    nodeTypeDefinition: NodeTypeDefinition;
    onNodeConfigChange?: (nodeId: string, data: Partial<NodeFactoryData>) => void;
}

const NodeFactory = memo(({
    data,
    nodeTypeDefinition,
    onNodeConfigChange,
    ...props
}: NodeFactoryProps) => {
    // Transform the data to match DynamicNode expectations
    const transformedData = {
        ...(data as any),
        nodeType: (data as any)?.nodeTypeId,
        nodeTypeId: (data as any)?.nodeTypeId,
        label: (data as any)?.label || nodeTypeDefinition.name,
        description: (data as any)?.description || nodeTypeDefinition.description,
        fields: (data as any)?.fields || {},
        isConfiguring: (data as any)?.isConfiguring || false,
        // Initialize empty pin arrays - these will be populated by DynamicNode
        triggerPins: [],
        inputPins: [],
        nextPins: [],
        outputPins: []
    };

    return (
        <DynamicNode
            {...props}
            data={transformedData}
            nodeTypeDefinition={nodeTypeDefinition}
            onNodeConfigChange={onNodeConfigChange}
        />
    );
});

NodeFactory.displayName = 'NodeFactory';

export default NodeFactory;

