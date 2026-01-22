import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

interface IteratorNodeData {
  label: string;
  iterations?: number;
}

interface IteratorNodeProps {
  data: IteratorNodeData;
}

const IteratorNode = memo(({ data }: IteratorNodeProps) => {
  return (
    <div className="px-4 py-3 shadow-lg rounded-lg bg-white border border-gray-200 min-w-[150px]">
      <div className="flex items-center space-x-2 mb-2">
        <div className="w-3 h-3 bg-lime-500 rounded-full"></div>
        <div className="font-medium text-sm">{data.label}</div>
      </div>
      <div className="text-xs text-gray-500">
        <div>Loop {data.iterations || 'N'} times</div>
      </div>
      
      {/* Input and multiple output handles */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 !bg-lime-500 !border-2 !border-white"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 !bg-lime-500 !border-2 !border-white"
        id="loop"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 !bg-lime-500 !border-2 !border-white"
        id="exit"
      />
    </div>
  );
});

IteratorNode.displayName = 'IteratorNode';

export default IteratorNode;