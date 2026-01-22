import { memo } from 'react';
import { NodeProps } from '@xyflow/react';
import BaseNode, { BaseNodeData, BaseNodeProps } from './BaseNode';
import { NodeTypeDefinition } from '@/services/nodeTypeService';

export interface DynamicNodeData extends BaseNodeData {
    nodeTypeId: string;
}

export interface DynamicNodeProps extends NodeProps {
    data: DynamicNodeData;
    nodeTypeDefinition: NodeTypeDefinition;
    onNodeConfigChange?: (nodeId: string, data: Partial<BaseNodeData>) => void;
}

const DynamicNode = memo(({
    data,
    nodeTypeDefinition,
    onNodeConfigChange,
    ...props
}: DynamicNodeProps) => {
    // Transform API definition to BaseNodeData format
    const transformedData: BaseNodeData = {
        ...(data as any),
        label: (data as any)?.label || nodeTypeDefinition.name,
        description: (data as any)?.description || nodeTypeDefinition.description,
        nodeType: (data as any)?.nodeType || nodeTypeDefinition.id,
        nodeTypeDefinition,
        triggerPins: nodeTypeDefinition.pins.trigger_pins.map((pin, index) => ({
            name: pin.name,
            id: `trigger-${index}`
        })),
        inputPins: nodeTypeDefinition.pins.input_pins.map((pin, index) => ({
            name: pin.name,
            id: `input-${index}`
        })),
        nextPins: nodeTypeDefinition.pins.next_pins.map((pin, index) => ({
            name: pin.name,
            id: `next-${index}`
        })),
        outputPins: nodeTypeDefinition.pins.output_pins.map((pin, index) => ({
            name: pin.name,
            id: `output-${index}`
        })),
        fields: (data as any)?.fields || {},
        isConfiguring: (data as any)?.isConfiguring || false
    };

    return (
        <BaseNode
            {...props}
            data={transformedData}
            onNodeConfigChange={onNodeConfigChange}
        />
    );
});

DynamicNode.displayName = 'DynamicNode';

export default DynamicNode;

