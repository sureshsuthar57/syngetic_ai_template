import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

interface EntryNodeData {
  label: string;
  description?: string;
}

interface EntryNodeProps {
  data: EntryNodeData;
}

const EntryNode = memo(({ data }: EntryNodeProps) => {
  return (
    <div className="px-4 py-3 shadow-lg rounded-lg bg-white border border-gray-200 min-w-[150px]">
      <div className="flex items-center space-x-2 mb-2">
        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
        <div className="font-medium text-sm">{data.label}</div>
      </div>
      {data.description && (
        <div className="text-xs text-gray-500">{data.description}</div>
      )}
      
      {/* Only output handle for entry node */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 !bg-green-500 !border-2 !border-white"
      />
    </div>
  );
});

EntryNode.displayName = 'EntryNode';

export default EntryNode;