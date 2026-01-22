import { useState, useEffect } from 'react';
import { Search, Plus, Zap, Database, Code, MessageSquare, Settings, GitBranch, RotateCcw, Key, Globe, FileText, Hash } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useNodeTypesAPI, type NodeTypeDefinition } from '@/services/nodeTypesService';

interface NodePaletteProps {
  onDragStart: (nodeType: NodeTypeDefinition) => void;
}

// Icon mapping for different node types
const getNodeIcon = (nodeId: string) => {
  const iconMap: Record<string, any> = {
    'API': Code,
    'ToJson': Hash,
    'KeyValueSet': Key,
    'KeyValueGet': Key,
    'GlobalData': Globe,
    'Response': MessageSquare,
    'Iterator': RotateCcw,
    'Entry': Zap,
    'Switch': GitBranch,
    'Parameter': Settings,
    'Text': FileText,
    'LLM': MessageSquare,
  };
  return iconMap[nodeId] || Database;
};

// Color mapping for different node types
const getNodeColor = (nodeId: string) => {
  const colorMap: Record<string, string> = {
    'API': 'bg-blue-500',
    'ToJson': 'bg-amber-500',
    'KeyValueSet': 'bg-red-500',
    'KeyValueGet': 'bg-red-400',
    'GlobalData': 'bg-cyan-500',
    'Response': 'bg-emerald-500',
    'Iterator': 'bg-lime-500',
    'Entry': 'bg-green-500',
    'Switch': 'bg-orange-500',
    'Parameter': 'bg-indigo-500',
    'Text': 'bg-purple-500',
    'LLM': 'bg-pink-500',
  };
  return colorMap[nodeId] || 'bg-gray-500';
};

export default function NodePalette({ onDragStart }: NodePaletteProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [nodeTypes, setNodeTypes] = useState<NodeTypeDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const nodeTypesAPI = useNodeTypesAPI();

  useEffect(() => {
    const fetchNodeTypes = async () => {
      try {
        const types = await nodeTypesAPI.getNodeTypes();
        setNodeTypes(types);
      } catch (error) {
        console.error('Failed to fetch node types:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNodeTypes();
  }, [nodeTypesAPI]);

  const filteredNodeTypes = nodeTypes.filter(nodeType =>
    nodeType.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    nodeType.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDragStart = (e: React.DragEvent, nodeType: NodeTypeDefinition) => {
    e.dataTransfer.setData('application/reactflow', JSON.stringify(nodeType));
    e.dataTransfer.effectAllowed = 'move';
    onDragStart(nodeType);
  };

  if (loading) {
    return (
      <Card className="w-80 h-full animate-fade-in">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Plus className="w-5 h-5" />
            <span>Node Palette</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-80 h-full animate-fade-in">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center space-x-2">
          <Plus className="w-5 h-5" />
          <span>Node Palette</span>
        </CardTitle>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search nodes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <ScrollArea className="h-[calc(100vh-200px)] scrollbar-modern">
          <div className="p-4 space-y-2">
            {filteredNodeTypes.map((nodeType) => {
              const Icon = getNodeIcon(nodeType.id);
              const colorClass = getNodeColor(nodeType.id);

              return (
                <div
                  key={nodeType.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, nodeType)}
                  className="group cursor-grab active:cursor-grabbing p-3 border rounded-lg hover:border-primary/50 transition-all duration-200 hover:shadow-md animate-fade-in"
                  style={{ animationDelay: `${nodeTypes.indexOf(nodeType) * 50}ms` }}
                >
                  <div className="flex items-start space-x-3">
                    <div className={`p-2 rounded-lg ${colorClass} text-white group-hover:scale-110 transition-transform`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm group-hover:text-primary transition-colors">
                        {nodeType.name}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {nodeType.description}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {nodeType.pins.trigger_pins.length > 0 && (
                          <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
                            Trigger
                          </Badge>
                        )}
                        {nodeType.pins.input_pins.length > 0 && (
                          <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                            Input
                          </Badge>
                        )}
                        {nodeType.pins.output_pins.length > 0 && (
                          <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                            Output
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredNodeTypes.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No nodes found matching "{searchTerm}"</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}