import { NodeTypeDefinition } from '@/services/nodeTypeService';

// API response types for workflow data
export interface ApiNodeType extends NodeTypeDefinition {}

export interface ApiWorkflowNode {
  id: string;
  label: string;
  nodeType: string;
  nodeData: { x: number; y: number };
  pins: {
    input_pins: Array<{ name: string; id: string }>;
    output_pins: Array<{ name: string; id: string }>;
    next_pins: Array<{ name: string; id: string; editable?: boolean }>;
    trigger_pins: Array<{ name: string; id: string }>;
  };
  configuration?: Record<string, any>;
  workflow_id: string;
}

export interface ApiConnection {
  id: string;
  source_node: string;
  destination_node: string;
  source_pin: string;
  destination_pin: string;
}

// React Flow node data interfaces
export interface WorkflowNodeData extends Record<string, unknown> {
  label: string;
  description?: string;
  nodeType: string;
  nodeTypeDefinition?: NodeTypeDefinition;
  triggerPins: Array<{ name: string; id: string }>;
  inputPins: Array<{ name: string; id: string }>;
  nextPins: Array<{ name: string; id: string }>;
  outputPins: Array<{ name: string; id: string }>;
  outPins?: Array<{ name: string; id: string }>; // For compatibility
  fields: Record<string, any>;
  configuration: Record<string, any>;
  category?: string;
  url?: string;
  method?: string;
  headers?: string;
  body?: string;
  schema?: string;
  parameterDescription?: string;
  debug?: string;
  text?: string;
  key?: string;
  value?: string;
  instructions?: string;
  message?: string;
  pinMappings: {
    input_pins: Array<{ name: string; id: string }>;
    output_pins: Array<{ name: string; id: string }>;
    next_pins: Array<{ name: string; id: string }>;
    trigger_pins: Array<{ name: string; id: string }>;
  };
  isConfiguring?: boolean;
}

// Workflow API functions
export interface WorkflowAPI {
  updateNode: (nodeId: string, nodeData: Partial<WorkflowNodeData>) => Promise<void>;
  saveWorkflow: (nodes: any[], edges: any[]) => Promise<void>;
  loadWorkflow: (workflowId: string) => Promise<{ nodes: any[]; edges: any[] }>;
}

// Workflow Logs Types
export interface WorkflowLogEvent {
    created_at: number;
    event: string;
    id: string;
    node_label: string;
    node_type: string;
    error?: string | null;
    data?: any;
}

export interface WorkflowLog {
    created_at: number;
    events: WorkflowLogEvent[];
    id: string;
    workflow_id: string;
    workflow_name: string;
}

export interface WorkflowEventDetail {
    event: {
        created_at: number;
        data: {
            configuration?: any;
            input_data?: any;
            triggering_connection?: any;
            connections_triggered?: any[];
            [key: string]: any;
        };
        error: string | null;
        event: string;
        id: string;
        node_label: string;
        node_type: string;
    };
    id: string;
}

// Node type icons mapping
export interface NodeTypeIcon {
    [key: string]: {
        icon: string;
        color: string;
        bgColor: string;
    };
}