import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

interface KeyValueGetNodeData {
  label: string;
  key?: string;
}

interface KeyValueGetNodeProps {
  data: KeyValueGetNodeData;
}

const KeyValueGetNode = memo(({ data }: KeyValueGetNodeProps) => {
  return (
    <div className="px-4 py-3 shadow-lg rounded-lg bg-white border border-gray-200 min-w-[150px]">
      <div className="flex items-center space-x-2 mb-2">
        <div className="w-3 h-3 bg-red-400 rounded-full"></div>
        <div className="font-medium text-sm">{data.label}</div>
      </div>
      <div className="text-xs text-gray-500">
        <div>Get Key: {data.key || 'undefined'}</div>
      </div>
      
      {/* Input and output handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 !bg-red-400 !border-2 !border-white"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 !bg-red-400 !border-2 !border-white"
      />
    </div>
  );
});

KeyValueGetNode.displayName = 'KeyValueGetNode';

export default KeyValueGetNode;