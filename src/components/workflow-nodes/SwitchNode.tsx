import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

interface SwitchNodeData {
  label: string;
  condition?: string;
}

interface SwitchNodeProps {
  data: SwitchNodeData;
}

const SwitchNode = memo(({ data }: SwitchNodeProps) => {
  return (
    <div className="px-4 py-3 shadow-lg rounded-lg bg-white border border-gray-200 min-w-[150px]">
      <div className="flex items-center space-x-2 mb-2">
        <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
        <div className="font-medium text-sm">{data.label}</div>
      </div>
      <div className="text-xs text-gray-500">
        <div>{data.condition || 'If/else condition'}</div>
      </div>
      
      {/* Input and multiple output handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 !bg-orange-500 !border-2 !border-white"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 !bg-green-500 !border-2 !border-white"
        id="true"
        style={{ top: '30%' }}
      />
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 !bg-red-500 !border-2 !border-white"
        id="false"
        style={{ top: '70%' }}
      />
    </div>
  );
});

SwitchNode.displayName = 'SwitchNode';

export default SwitchNode;