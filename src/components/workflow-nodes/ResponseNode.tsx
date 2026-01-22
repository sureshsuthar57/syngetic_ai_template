import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';

interface ResponseNodeData {
  label: string;
  responseType?: string;
}

interface ResponseNodeProps {
  data: ResponseNodeData;
}

const ResponseNode = memo(({ data }: ResponseNodeProps) => {
  return (
    <div className="px-4 py-3 shadow-lg rounded-lg bg-white border border-gray-200 min-w-[150px]">
      <div className="flex items-center space-x-2 mb-2">
        <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
        <div className="font-medium text-sm">{data.label}</div>
      </div>
      <div className="text-xs text-gray-500">
        <div>Type: {data.responseType || 'JSON'}</div>
      </div>
      
      {/* Only input handle for response node */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 !bg-emerald-500 !border-2 !border-white"
      />
    </div>
  );
});

ResponseNode.displayName = 'ResponseNode';

export default ResponseNode;