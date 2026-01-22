import { useState, useEffect } from 'react';
import { X, Settings } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { NodeTypeDefinition } from '@/services/nodeTypesService';

interface NodeEditorProps {
  nodeId: string | null;
  nodeData: any;
  nodeType: NodeTypeDefinition | null;
  position: { x: number; y: number };
  onClose: () => void;
  onSave: (nodeId: string, data: any) => void;
}

export default function NodeEditor({
  nodeId,
  nodeData,
  nodeType,
  position,
  onClose,
  onSave
}: NodeEditorProps) {
  const [formData, setFormData] = useState<Record<string, any>>({});

  useEffect(() => {
    if (nodeData) {
      setFormData(nodeData.fields || {});
    }
  }, [nodeData]);

  if (!nodeId || !nodeType) return null;

  const handleSave = async () => {
    try {
      // Call dummy update API
      await fetch('https://example.com/api/nodes/' + nodeId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...nodeData, fields: formData })
      });
      onSave(nodeId, { ...nodeData, fields: formData });
      onClose();
    } catch (error) {
      console.error('Failed to update node:', error);
    }
  };


  const renderField = (field: any) => {
    const value = formData[field.id] || '';

    switch (field.type) {
      case 'SingleLine':
        return (
          <Input
            id={field.id}
            value={value}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              [field.id]: e.target.value
            }))}
            placeholder={`Enter ${field.label.toLowerCase()}`}
          />
        );

      case 'Text':
        return (
          <Textarea
            id={field.id}
            value={value}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              [field.id]: e.target.value
            }))}
            placeholder={`Enter ${field.label.toLowerCase()}`}
            rows={3}
          />
        );

      case 'SingleSelect':
        return (
          <Select
            value={value}
            onValueChange={(newValue) => setFormData(prev => ({
              ...prev,
              [field.id]: newValue
            }))}
          >
            <SelectTrigger>
              <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option: string) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      default:
        return null;
    }
  };

  return (
    <div
      className="absolute z-50 animate-scale-in"
      style={{
        left: position.x + 220,
        top: position.y,
        minWidth: '320px',
        maxWidth: '500px'
      }}
    >
      <Card className="shadow-lg border-2 border-primary/20">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div className="flex items-center space-x-2">
            <Settings className="w-4 h-4 text-primary" />
            <CardTitle className="text-base">{nodeType.name}</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-6 w-6 p-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {nodeType.description && (
            <p className="text-sm text-muted-foreground">
              {nodeType.description}
            </p>
          )}

          {nodeType.fields.length > 0 ? (
            <div className="space-y-3">
              {nodeType.fields.map((field) => (
                <div key={field.id} className="space-y-2">
                  <Label htmlFor={field.id} className="text-sm font-medium">
                    {field.label}
                  </Label>
                  {renderField(field)}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">
              No configuration required for this node.
            </p>
          )}

          <div className="flex justify-end pt-2">
            <div className="flex space-x-2">
              <Button variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSave}>
                Update
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}