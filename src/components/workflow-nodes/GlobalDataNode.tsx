import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

interface GlobalDataNodeData {
  label: string;
  operation?: string;
}

interface GlobalDataNodeProps {
  data: GlobalDataNodeData;
}

const GlobalDataNode = memo(({ data }: GlobalDataNodeProps) => {
  return (
    <div className="px-4 py-3 shadow-lg rounded-lg bg-white border border-gray-200 min-w-[150px]">
      <div className="flex items-center space-x-2 mb-2">
        <div className="w-3 h-3 bg-cyan-500 rounded-full"></div>
        <div className="font-medium text-sm">{data.label}</div>
      </div>
      <div className="text-xs text-gray-500">
        <div>{data.operation || 'Global storage'}</div>
      </div>
      
      {/* Input and output handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 !bg-cyan-500 !border-2 !border-white"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 !bg-cyan-500 !border-2 !border-white"
      />
    </div>
  );
});

GlobalDataNode.displayName = 'GlobalDataNode';

export default GlobalDataNode;