import React, { useState, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Copy, Check, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useApiService } from '@/services/useApiService';

interface WebhookNodePropertiesProps {
  workflowId: string;
  nodeId: string;
  nodeData: any;
  onDataChange: (data: any) => void;
  isLight?: boolean;
}

interface WebhookUrlResponse {
  url?: string;
  hash?: string;
  path?: string;
  note?: string;
}

const WebhookNodeProperties: React.FC<WebhookNodePropertiesProps> = ({
  workflowId,
  nodeId,
  nodeData,
  onDataChange,
  isLight = false,
}) => {
  const { get } = useApiService();
  const [label, setLabel] = useState(nodeData?.label || 'Webhook Trigger');
  const [path, setPath] = useState(nodeData?.configuration?.path || '');
  const [methods, setMethods] = useState(nodeData?.configuration?.methods || 'POST');
  const [responseMode, setResponseMode] = useState(nodeData?.configuration?.responseMode || 'immediate');
  const [responseTimeout, setResponseTimeout] = useState(nodeData?.configuration?.responseTimeout || '30');
  const [webhookUrl, setWebhookUrl] = useState<string | null>(null);
  const [webhookStatus, setWebhookStatus] = useState<'active' | 'inactive' | 'loading'>('loading');
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch webhook URL on mount and when nodeId changes
  useEffect(() => {
    fetchWebhookUrl();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflowId, nodeId]);

  // Refresh webhook URL when nodeData configuration changes (after save)
  useEffect(() => {
    if (nodeData?.configuration) {
      // Small delay to ensure backend has processed the update
      const timer = setTimeout(() => {
        fetchWebhookUrl();
      }, 500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeData?.configuration?.path, nodeData?.configuration?.methods, nodeData?.configuration?.responseMode]);

  const fetchWebhookUrl = async () => {
    try {
      setWebhookStatus('loading');
      const response = await get<WebhookUrlResponse>(
        `/workflow/${workflowId}/webhook/${nodeId}/url`
      );
      
      const data = response.data;
      
      if (data.url) {
        setWebhookUrl(data.url);
        setWebhookStatus('active');
      } else if (data.note && data.note.includes('not registered')) {
        setWebhookStatus('inactive');
        setWebhookUrl(null);
      } else {
        setWebhookStatus('inactive');
        setWebhookUrl(null);
      }
    } catch (error) {
      console.error('Failed to fetch webhook URL:', error);
      setWebhookStatus('inactive');
      setWebhookUrl(null);
    }
  };

  // Expose refresh function via effect to trigger refresh after save
  useEffect(() => {
    // Refresh webhook URL when nodeData configuration changes (after save)
    if (nodeData?.configuration) {
      const timer = setTimeout(() => {
        fetchWebhookUrl();
      }, 500); // Small delay to ensure backend has processed the update
      return () => clearTimeout(timer);
    }
  }, [nodeData?.configuration?.path, nodeData?.configuration?.methods, nodeData?.configuration?.responseMode]);

  // Validate form fields
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    // HTTP Methods is required
    if (!methods) {
      newErrors.methods = 'HTTP Methods is required';
    }

    // Response Mode is required
    if (!responseMode) {
      newErrors.responseMode = 'Response Mode is required';
    }

    // Response Timeout validation (if workflow mode)
    if (responseMode === 'workflow') {
      const timeout = parseInt(responseTimeout || '30');
      if (isNaN(timeout) || timeout <= 0) {
        newErrors.responseTimeout = 'Response Timeout must be a positive number';
      }
      if (timeout > 3600) {
        newErrors.responseTimeout = 'Response Timeout cannot exceed 3600 seconds (1 hour)';
      }
    }

    // Path validation (if provided)
    if (path && path.trim() !== '') {
      const trimmedPath = path.trim();
      if (!trimmedPath.startsWith('/')) {
        newErrors.path = 'Path must start with /';
      } else if (!/^[a-zA-Z0-9/_-]+$/.test(trimmedPath)) {
        newErrors.path = 'Path can only contain alphanumeric characters, /, -, and _';
      } else if (trimmedPath.includes(' ')) {
        newErrors.path = 'Path cannot contain spaces';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Update parent component when form data changes
  useEffect(() => {
    // Validate before updating
    if (!validate()) {
      return;
    }

    const configuration: any = {
      path: path.trim() || '', // Empty string, not undefined
      methods: methods,
      responseMode: responseMode,
    };

    // Only include responseTimeout for workflow mode
    if (responseMode === 'workflow') {
      configuration.responseTimeout = responseTimeout || '30';
    }

    onDataChange({
      label,
      configuration,
    });
  }, [label, path, methods, responseMode, responseTimeout, onDataChange]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('URL copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
      toast.error('Failed to copy URL');
    }
  };

  const handleTimeoutChange = (value: string) => {
    // Only allow numeric input
    if (value === '' || /^\d+$/.test(value)) {
      setResponseTimeout(value);
    }
  };

  return (
    <div className="space-y-4">
      {/* Label Field */}
      <div>
        <Label
          htmlFor="webhook-label"
          className={cn(
            'text-sm font-medium',
            isLight ? 'text-slate-700' : 'text-slate-300'
          )}
        >
          Label
        </Label>
        <Input
          id="webhook-label"
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Webhook Trigger"
          className={cn(
            'mt-1',
            isLight
              ? 'bg-white border-gray-300 text-slate-900 placeholder:text-gray-400'
              : 'bg-slate-700 border-slate-600 text-white placeholder:text-slate-400'
          )}
        />
      </div>

      {/* Webhook Path Field */}
      <div>
        <Label
          htmlFor="webhook-path"
          className={cn(
            'text-sm font-medium',
            isLight ? 'text-slate-700' : 'text-slate-300'
          )}
        >
          Webhook Path
        </Label>
        <Input
          id="webhook-path"
          type="text"
          value={path}
          onChange={(e) => setPath(e.target.value)}
          placeholder="Enter webhook path (leave empty for auto-generation)"
          className={cn(
            'mt-1',
            isLight
              ? 'bg-white border-gray-300 text-slate-900 placeholder:text-gray-400'
              : 'bg-slate-700 border-slate-600 text-white placeholder:text-slate-400',
            errors.path && 'border-red-500'
          )}
        />
        {errors.path && (
          <p className={cn('mt-1 text-xs text-red-500')}>
            {errors.path}
          </p>
        )}
        <p
          className={cn(
            'mt-1 text-xs',
            isLight ? 'text-gray-500' : 'text-slate-400'
          )}
        >
          Leave empty to auto-generate URL, or enter custom path
        </p>
      </div>

      {/* HTTP Methods Field */}
      <div>
        <Label
          htmlFor="webhook-methods"
          className={cn(
            'text-sm font-medium',
            isLight ? 'text-slate-700' : 'text-slate-300'
          )}
        >
          HTTP Methods *
        </Label>
        <Select value={methods} onValueChange={setMethods}>
          <SelectTrigger
            className={cn(
              'mt-1',
              isLight
                ? 'bg-white border-gray-300 text-slate-900'
                : 'bg-slate-700 border-slate-600 text-white',
              errors.methods && 'border-red-500'
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            className={cn(
              isLight
                ? 'bg-white border-gray-300 text-slate-900'
                : 'bg-slate-700 border-slate-600 text-white'
            )}
          >
            <SelectItem value="GET">GET</SelectItem>
            <SelectItem value="POST">POST</SelectItem>
            <SelectItem value="PUT">PUT</SelectItem>
            <SelectItem value="PATCH">PATCH</SelectItem>
            <SelectItem value="DELETE">DELETE</SelectItem>
            <SelectItem value="ALL">ALL</SelectItem>
          </SelectContent>
        </Select>
        {errors.methods && (
          <p className={cn('mt-1 text-xs text-red-500')}>
            {errors.methods}
          </p>
        )}
      </div>

      {/* Response Mode Field */}
      <div>
        <Label
          htmlFor="webhook-response-mode"
          className={cn(
            'text-sm font-medium',
            isLight ? 'text-slate-700' : 'text-slate-300'
          )}
        >
          Response Mode *
        </Label>
        <Select value={responseMode} onValueChange={setResponseMode}>
          <SelectTrigger
            className={cn(
              'mt-1',
              isLight
                ? 'bg-white border-gray-300 text-slate-900'
                : 'bg-slate-700 border-slate-600 text-white',
              errors.responseMode && 'border-red-500'
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            className={cn(
              isLight
                ? 'bg-white border-gray-300 text-slate-900'
                : 'bg-slate-700 border-slate-600 text-white'
            )}
          >
            <SelectItem value="immediate">Immediate</SelectItem>
            <SelectItem value="workflow">Workflow</SelectItem>
          </SelectContent>
        </Select>
        {errors.responseMode && (
          <p className={cn('mt-1 text-xs text-red-500')}>
            {errors.responseMode}
          </p>
        )}
        <p
          className={cn(
            'mt-1 text-xs',
            isLight ? 'text-gray-500' : 'text-slate-400'
          )}
        >
          {responseMode === 'immediate'
            ? 'Returns response immediately, workflow continues in background'
            : 'Waits for Response node to send HTTP response'}
        </p>
      </div>

      {/* Response Timeout Field - Only show for workflow mode */}
      {responseMode === 'workflow' && (
        <div>
          <Label
            htmlFor="webhook-timeout"
            className={cn(
              'text-sm font-medium',
              isLight ? 'text-slate-700' : 'text-slate-300'
            )}
          >
            Response Timeout (seconds)
          </Label>
          <Input
            id="webhook-timeout"
            type="text"
            value={responseTimeout}
            onChange={(e) => handleTimeoutChange(e.target.value)}
            placeholder="30"
            className={cn(
              'mt-1',
              isLight
                ? 'bg-white border-gray-300 text-slate-900 placeholder:text-gray-400'
                : 'bg-slate-700 border-slate-600 text-white placeholder:text-slate-400'
            )}
          />
          <p
            className={cn(
              'mt-1 text-xs',
              isLight ? 'text-gray-500' : 'text-slate-400'
            )}
          >
            Workflow will stop if no response received within this time
          </p>
        </div>
      )}

      {/* Webhook URL Display */}
      {webhookUrl && (
        <Card
          className={cn(
            'p-4 mt-4',
            isLight
              ? 'bg-gray-50 border-gray-200'
              : 'bg-slate-700/50 border-slate-600'
          )}
        >
          <div className="flex items-center justify-between mb-2">
            <Label
              className={cn(
                'text-sm font-medium',
                isLight ? 'text-slate-700' : 'text-slate-300'
              )}
            >
              Webhook URL
            </Label>
            <Badge
              variant={webhookStatus === 'active' ? 'default' : 'secondary'}
              className={cn(
                webhookStatus === 'active'
                  ? 'bg-green-600 text-white'
                  : 'bg-yellow-600 text-white'
              )}
            >
              {webhookStatus === 'loading' ? 'Loading...' : webhookStatus === 'active' ? 'Active' : 'Inactive'}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="text"
              value={webhookUrl}
              readOnly
              className={cn(
                'font-mono text-xs',
                isLight
                  ? 'bg-white border-gray-300 text-slate-900'
                  : 'bg-slate-800 border-slate-600 text-white'
              )}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => copyToClipboard(webhookUrl)}
              className={cn(
                'shrink-0',
                isLight
                  ? 'border-gray-300 hover:bg-gray-100'
                  : 'border-slate-600 hover:bg-slate-700'
              )}
            >
              {copied ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          </div>
          <p
            className={cn(
              'mt-2 text-xs',
              isLight ? 'text-gray-500' : 'text-slate-400'
            )}
          >
            Use this URL to trigger the workflow via HTTP request
          </p>
        </Card>
      )}

      {/* Webhook Status Warning */}
      {webhookStatus === 'inactive' && !webhookUrl && (
        <Card
          className={cn(
            'p-3 mt-4',
            isLight
              ? 'bg-yellow-50 border-yellow-200'
              : 'bg-yellow-900/20 border-yellow-800'
          )}
        >
          <div className="flex items-start gap-2">
            <AlertCircle className={cn('w-4 h-4 mt-0.5', isLight ? 'text-yellow-600' : 'text-yellow-400')} />
            <div>
              <p
                className={cn(
                  'text-xs font-medium',
                  isLight ? 'text-yellow-800' : 'text-yellow-300'
                )}
              >
                Webhook not registered
              </p>
              <p
                className={cn(
                  'text-xs mt-1',
                  isLight ? 'text-yellow-700' : 'text-yellow-400'
                )}
              >
                Save the webhook node configuration to register it.
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default WebhookNodeProperties;

