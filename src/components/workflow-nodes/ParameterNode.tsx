import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

interface ParameterNodeData {
  label: string;
  parameterName?: string;
  defaultValue?: string;
}

interface ParameterNodeProps {
  data: ParameterNodeData;
}

const ParameterNode = memo(({ data }: ParameterNodeProps) => {
  return (
    <div className="px-4 py-3 shadow-lg rounded-lg bg-white border border-gray-200 min-w-[150px]">
      <div className="flex items-center space-x-2 mb-2">
        <div className="w-3 h-3 bg-indigo-500 rounded-full"></div>
        <div className="font-medium text-sm">{data.label}</div>
      </div>
      <div className="text-xs text-gray-500 space-y-1">
        <div>{data.parameterName || 'parameter'}</div>
        <div>Default: {data.defaultValue || 'none'}</div>
      </div>
      
      {/* Only output handle for parameter node */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 !bg-indigo-500 !border-2 !border-white"
      />
    </div>
  );
});

ParameterNode.displayName = 'ParameterNode';

export default ParameterNode;