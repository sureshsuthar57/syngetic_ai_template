import { useState } from 'react';
import { X, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface EdgeDetailsDialogProps {
  edge: {
    id: string;
    source: string;
    target: string;
    sourceHandle?: string;
    targetHandle?: string;
  } | null;
  sourceNodeLabel?: string;
  targetNodeLabel?: string;
  sourcePinLabel?: string;
  targetPinLabel?: string;
  onClose: () => void;
  onDelete: (edgeId: string) => void;
}

export default function EdgeDetailsDialog({
  edge,
  sourceNodeLabel,
  targetNodeLabel,
  sourcePinLabel,
  targetPinLabel,
  onClose,
  onDelete
}: EdgeDetailsDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!edge) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      // Call the onDelete function which will handle the API call
      await onDelete(edge.id);
      onClose();
    } catch (error) {
      console.error('Failed to delete connection:', error);
    } finally {
      setIsDeleting(false);
    }
  };


  return (
    <div
      className="fixed bottom-4 right-4 z-50 animate-scale-in"
      style={{
        minWidth: '240px',
        maxWidth: '280px'
      }}
    >
      <Card className="shadow-lg border-2 border-primary/20 bg-background">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full"></div>
            <CardTitle className="text-sm">Connection</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-5 w-5 p-0"
          >
            <X className="w-3 h-3" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">From</p>
              <p className="text-xs font-semibold">{sourceNodeLabel || edge.source}</p>
              <Badge variant="secondary" className="text-[10px] px-1 py-0">
                {sourcePinLabel || 'Unknown Pin'}
              </Badge>
            </div>
            <div className="text-muted-foreground text-sm">→</div>
            <div className="space-y-1 text-right">
              <p className="text-xs font-medium text-muted-foreground">To</p>
              <p className="text-xs font-semibold">{targetNodeLabel || edge.target}</p>
              <Badge variant="secondary" className="text-[10px] px-1 py-0">
                {targetPinLabel || 'Unknown Pin'}
              </Badge>
            </div>
          </div>

          <div className="flex justify-between pt-1">
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
              className="flex items-center space-x-1 h-7 px-2 text-xs"
            >
              <Trash2 className="w-3 h-3" />
              <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
            </Button>
            <Button variant="outline" size="sm" onClick={onClose} className="h-7 px-2 text-xs">
              Close
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}