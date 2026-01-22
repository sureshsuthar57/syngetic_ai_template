import { useApiService } from "./useApiService";
import { useMemo } from "react";
import { ApiConnection, ApiNodeType, ApiWorkflowNode } from "@/types/workflow";

// Interface for API response workflow
export interface ApiWorkflow {
  _attachments: string;
  _etag: string;
  _rid: string;
  _self: string;
  _ts: number;
  description: string;
  id: string;
  name: string;
  type: string;
  workflow_id: string;
}

// Interface for combined workflow structure
export interface CombinedWorkflow {
  id: string;
  name: string;
  description: string;
  status: "active" | "paused";
  triggers: number;
  actions: number;
  lastRun: string;
  success_rate: string;
  isApiWorkflow: boolean;
  originalApiWorkflow?: ApiWorkflow;
}

// Workflow API service using the new API service structure
export const useWorkflowAPI = () => {
  const { get, post, put, delete: deleteMethod } = useApiService();

  // Return a stable object to prevent unnecessary re-renders
  // Depend on all API methods
  return useMemo(
    () => ({
      // Get workflows for a specific agent
      async getAgentWorkflows(agentId: string): Promise<ApiWorkflow[]> {
        try {
          const response = await get<ApiWorkflow[]>(
            `/agent/${agentId}/workflows`
          );
          return response.data;
        } catch (error) {
          console.error("Error fetching agent workflows:", error);
          throw error;
        }
      },

      // Convert API workflow to combined workflow structure
      convertApiWorkflowToCombinedWorkflow(
        apiWorkflow: ApiWorkflow
      ): CombinedWorkflow {
        return {
          id: apiWorkflow.workflow_id,
          name: apiWorkflow.name,
          description: apiWorkflow.description,
          status: "active", // Default status
          triggers: 0, // Default values since API doesn't provide these
          actions: 0,
          lastRun: "Never",
          success_rate: "N/A",
          isApiWorkflow: true,
          originalApiWorkflow: apiWorkflow,
        };
      },

      // Load node types and store in localStorage
      async loadNodeTypes(): Promise<ApiNodeType[]> {
        try {
          // Check if node types are already in localStorage
          const cachedNodeTypes = localStorage.getItem("workflow_node_types");
          if (cachedNodeTypes) {
            const parsed = JSON.parse(cachedNodeTypes);
            // Check if cache is not too old (e.g., 1 hour)
            const cacheTime = localStorage.getItem(
              "workflow_node_types_timestamp"
            );
            if (cacheTime && Date.now() - parseInt(cacheTime) < 3600000) {
              console.log("Using cached node types");
              return parsed;
            }
          }

          // Fetch fresh node types from API
          console.log("Fetching node types from API");
          const nodeTypesRes = await get<ApiNodeType[]>("/workflow/node/types");
          const nodeTypes = nodeTypesRes.data;

          // Store in localStorage with timestamp
          localStorage.setItem(
            "workflow_node_types",
            JSON.stringify(nodeTypes)
          );
          localStorage.setItem(
            "workflow_node_types_timestamp",
            Date.now().toString()
          );

          console.log("Node types loaded and cached:", nodeTypes);
          return nodeTypes;
        } catch (error) {
          console.error("Failed to load node types", error);
          throw error;
        }
      },

      // Clear node types cache
      clearNodeTypesCache(): void {
        localStorage.removeItem("workflow_node_types");
        localStorage.removeItem("workflow_node_types_timestamp");
      },

      // Load workflow by ID - includes node types, nodes, and connections
      async loadWorkflowById(workflowId: string): Promise<{
        nodeTypes: ApiNodeType[];
        workflowNodes: ApiWorkflowNode[];
        connections: ApiConnection[];
      }> {
        try {
          console.log("Loading workflow:", workflowId);

          // Step 1: Load available node types (from cache or API)
          const nodeTypes = await this.loadNodeTypes();

          // Step 2: Load workflow nodes
          const nodesRes = await get<ApiWorkflowNode[]>(
            `/workflow/${workflowId}/nodes`
          );
          const workflowNodes = nodesRes.data;
          console.log("Workflow nodes loaded:", workflowNodes);

          // Step 3: Load workflow connections
          const connectionsRes = await get<ApiConnection[]>(
            `/workflow/${workflowId}/connections`
          );
          const connections = connectionsRes.data;
          console.log("Workflow connections loaded:", connections);

          return { nodeTypes, workflowNodes, connections };
        } catch (error) {
          console.error("Failed to load workflow", error);
          throw error;
        }
      },

      // Update a workflow node
      async updateNode(
        workflowId: string,
        nodeData: Partial<ApiWorkflowNode>
      ): Promise<any> {
        try {
          const response = await put<any, Partial<ApiWorkflowNode>>(
            `/workflow/${workflowId}/node`,
            nodeData
          );
          return response.data;
        } catch (error) {
          console.error("Error updating node:", error);
          throw error;
        }
      },

      // Save workflow (nodes and connections)
      async saveWorkflow(
        workflowId: string,
        nodes: any[],
        edges: any[]
      ): Promise<any> {
        try {
          // Transform nodes and edges to API format
          const workflowData = {
            nodes: nodes.map((node) => ({
              id: node.id,
              label: node.data.label || "",
              nodeType: node.type || node.data.nodeType,
              nodeData: {
                x: node.position.x,
                y: node.position.y,
              },
              pins: node.data.pinMappings || {
                input_pins: [],
                output_pins: [],
                next_pins: [],
                trigger_pins: [],
              },
              configuration: node.data.configuration || {},
              workflow_id: workflowId,
            })),
            connections: edges.map((edge) => ({
              id: edge.id,
              source_node: edge.source,
              destination_node: edge.target,
              source_pin: edge.sourceHandle || "",
              destination_pin: edge.targetHandle || "",
              workflow_id: workflowId,
            })),
          };

          const response = await put<any, typeof workflowData>(
            `/workflow/${workflowId}`,
            workflowData
          );
          return response.data;
        } catch (error) {
          console.error("Error saving workflow:", error);
          throw error;
        }
      },

      // Create a new workflow node
      async createNode(workflowId: string, nodeType: string): Promise<any> {
        try {
          const response = await post<any, {}>(
            `/workflow/${workflowId}/node?type=${encodeURIComponent(nodeType)}`,
            {}
          );
          return response.data;
        } catch (error) {
          console.error("Failed to create node:", error);
          throw error;
        }
      },

      // Update node position
      async updateNodePosition(
        workflowId: string,
        nodeId: string,
        label: string,
        x: number,
        y: number
      ): Promise<any> {
        try {
          const response = await put<
            any,
            {
              id: string;
              workflow_id: string;
              label: string;
              nodeData: { x: number; y: number };
            }
          >(`/workflow/${workflowId}/node`, {
            id: nodeId,
            workflow_id: workflowId,
            label: label,
            nodeData: { x, y },
          });
          return response.data;
        } catch (error) {
          console.error("Failed to update node position:", error);
          throw error;
        }
      },

      // Create a connection between nodes
      async createConnection(
        workflowId: string,
        sourceNode: string,
        sourcePin: string,
        destinationNode: string,
        destinationPin: string
      ): Promise<any> {
        try {
          const response = await post<
            any,
            {
              source_pin: string;
              destination_pin: string;
              source_node: string;
              destination_node: string;
            }
          >(`/workflow/${workflowId}/connection`, {
            source_pin: sourcePin,
            destination_pin: destinationPin,
            source_node: sourceNode,
            destination_node: destinationNode,
          });
          return response.data;
        } catch (error) {
          console.error("Failed to create connection:", error);
          throw error;
        }
      },

      // Delete a connection between nodes
      async deleteConnection(
        workflowId: string,
        sourcePinId: string,
        destinationPinId: string
      ): Promise<any> {
        try {
          const response = await deleteMethod<any>(
            `/workflow/${workflowId}/connection/${sourcePinId}/${destinationPinId}?sourcePinId=${encodeURIComponent(
              sourcePinId
            )}&destinationPinId=${encodeURIComponent(destinationPinId)}`
          );
          return response.data;
        } catch (error) {
          console.error("Failed to delete connection:", error);
          throw error;
        }
      },

      // Delete a workflow node
      async deleteNode(workflowId: string, nodeId: string): Promise<void> {
        try {
          // Call the actual delete API endpoint
          await deleteMethod(`/workflow/${workflowId}/node/${nodeId}`);
        } catch (error) {
          console.error("Failed to delete node:", error);
          throw error;
        }
      },

      // Create a new workflow
      async createWorkflow(
        agentId: string,
        workflowData: { name: string; description: string }
      ): Promise<any> {
        try {
          const response = await post<
            any,
            { name: string; description: string }
          >(`/workflow?agent_id=${agentId}`, workflowData);
          return response.data;
        } catch (error) {
          console.error("Error creating workflow:", error);
          throw error;
        }
      },

      // Delete a workflow
      async deleteWorkflow(agentId: string, workflowId: string): Promise<void> {
        try {
          const response = await post<any, string[]>(
            `/agent/${agentId}/workflows/remove`,
            [workflowId]
          );
          return response.data;
        } catch (error) {
          console.error("Error deleting workflow:", error);
          throw error;
        }
      },

      // Update workflow details (name and description)
      async updateWorkflowDetails(
        workflowId: string,
        workflowData: {
          name: string;
          description: string;
        }
      ): Promise<any> {
        try {
          const response = await put<
            any,
            { name: string; description: string; workflow_id: string }
          >(`/workflow/${workflowId}`, {
            ...workflowData,
            workflow_id: workflowId,
          });
          return response.data;
        } catch (error) {
          console.error("Error updating workflow details:", error);
          throw error;
        }
      },

      // Toggle workflow status
      async toggleWorkflowStatus(
        workflowId: string,
        status: "active" | "paused"
      ): Promise<void> {
        try {
          // TODO: Implement actual API call when endpoint is available
          console.log("Toggling workflow status:", workflowId, status);
        } catch (error) {
          console.error("Error toggling workflow status:", error);
          throw error;
        }
      },

      // Create a new input pin for a node
      async createInputPin(
        workflowId: string,
        nodeId: string,
        pinName: string,
        editable: boolean = true
      ): Promise<any> {
        try {
          const response = await post<any, { name: string; editable: boolean }>(
            `/workflow/${workflowId}/${nodeId}/input_pins`,
            { name: pinName, editable }
          );
          return response.data;
        } catch (error) {
          console.error("Failed to create input pin:", error);
          throw error;
        }
      },

      // Create a new output pin for a node
      async createOutputPin(
        workflowId: string,
        nodeId: string,
        pinName: string,
        editable: boolean = true
      ): Promise<any> {
        try {
          const response = await post<any, { name: string; editable: boolean }>(
            `/workflow/${workflowId}/${nodeId}/output_pins`,
            { name: pinName, editable }
          );
          return response.data;
        } catch (error) {
          console.error("Failed to create output pin:", error);
          throw error;
        }
      },

      // Create a new next pin for a node
      async createNextPin(
        workflowId: string,
        nodeId: string,
        pinName: string,
        editable: boolean = true
      ): Promise<any> {
        try {
          const response = await post<any, { name: string; editable: boolean }>(
            `/workflow/${workflowId}/${nodeId}/next_pins`,
            { name: pinName, editable }
          );
          return response.data;
        } catch (error) {
          console.error("Failed to create next pin:", error);
          throw error;
        }
      },

      // Delete a pin from a node
      async deletePin(
        workflowId: string,
        nodeId: string,
        pinType: "input_pins" | "output_pins" | "next_pins",
        pinId: string
      ): Promise<void> {
        try {
          await deleteMethod(
            `/workflow/${workflowId}/${nodeId}/${pinType}/${pinId}`
          );
        } catch (error) {
          console.error("Failed to delete pin:", error);
          throw error;
        }
      },

      // Update a pin name
      async updatePin(
        workflowId: string,
        nodeId: string,
        pinType: "input_pins" | "output_pins" | "next_pins",
        pinId: string,
        pinName: string,
        editable: boolean = true
      ): Promise<any> {
        try {
          const response = await put<
            any,
            { editable: boolean; id: string; name: string }
          >(`/workflow/${workflowId}/${nodeId}/${pinType}`, {
            editable,
            id: pinId,
            name: pinName,
          });
          return response.data;
        } catch (error) {
          console.error("Failed to update pin:", error);
          throw error;
        }
      },

      // Start debug session for a workflow
      async startDebug(workflowId: string, agentId: string): Promise<any> {
        try {
          const response = await post<any, {}>(
            `/workflow/${workflowId}/debug?agent_id=${agentId}`,
            {}
          );
          return response.data;
        } catch (error) {
          console.error("Failed to start debug session:", error);
          throw error;
        }
      },

      // Execute next debug step
      async nextDebugStep(
        workflowId: string,
        stateId: string,
        agentId: string
      ): Promise<any> {
        try {
          const response = await post<any, {}>(
            `/workflow/${workflowId}/debug/${stateId}?agent_id=${agentId}`,
            {}
          );
          return response.data;
        } catch (error) {
          console.error("Failed to execute next debug step:", error);
          throw error;
        }
      },

      // Export workflow as JSON
      async exportWorkflow(workflowId: string): Promise<any> {
        try {
          const response = await get<any>(`/workflow/${workflowId}/export`);
          return response.data;
        } catch (error) {
          console.error("Failed to export workflow:", error);
          throw error;
        }
      },

      // Import workflow from JSON
      async importWorkflow(agentId: string, workflowData: any): Promise<any> {
        try {
          const response = await post<any, any>(
            `/agent/${agentId}/workflow/import`,
            workflowData
          );
          return response.data;
        } catch (error) {
          console.error("Failed to import workflow:", error);
          throw error;
        }
      },

      // Undo/Redo history management (for future backend support)
      // These methods provide the API interface for backend-based undo/redo functionality
      // When the backend is ready, these endpoints will be implemented:
      // - POST /workflow/:workflowId/undo-redo/history - Save history
      // - GET /workflow/:workflowId/undo-redo/history - Load history
      // - DELETE /workflow/:workflowId/undo-redo/history - Clear history

      async saveUndoRedoHistory(
        workflowId: string,
        history: { past: any[]; future: any[] }
      ): Promise<any> {
        try {
          const response = await post<any, typeof history>(
            `/workflow/${workflowId}/undo-redo/history`,
            history
          );
          return response.data;
        } catch (error) {
          console.error("Error saving undo/redo history:", error);
          throw error;
        }
      },

      async loadUndoRedoHistory(workflowId: string): Promise<any> {
        try {
          const response = await get<any>(
            `/workflow/${workflowId}/undo-redo/history`
          );
          return response.data;
        } catch (error) {
          console.error("Error loading undo/redo history:", error);
          throw error;
        }
      },

      async clearUndoRedoHistory(workflowId: string): Promise<void> {
        try {
          await deleteMethod(`/workflow/${workflowId}/undo-redo/history`);
        } catch (error) {
          console.error("Error clearing undo/redo history:", error);
          throw error;
        }
      },

      async createNotes(workflowId: string): Promise<any> {
        try {
          const response = await post<any, {}>(
            `/workflow/${workflowId}/note`,
            {}
          );
          return response.data;
        } catch (error) {
          console.error("Failed to create node:", error);
          throw error;
        }
      },

      async getNotes(workflowId: string): Promise<any[]> {
        try {
          const res = await get<any[]>(`/workflow/${workflowId}/notes`);
          return res.data || [];
        } catch (error) {
          console.error("Failed to load notes:", error);
          throw error;
        }
      },

      // Update note position
      async updateNote(
        workflowId: string,
        noteId: string,
        content: string,
        position: { x: number; y: number }
      ): Promise<any> {
        try {
          const response = await put<
            any,
            {
              id: string;
              content: string;
              data: {
                position: {
                  x: number;
                  y: number;
                };
              };
            }
          >(`/workflow/${workflowId}/note`, {
            id: noteId,
            content: content,
            data: {
              position: {
                x: position.x,
                y: position.y,
              },
            },
          });
          return response.data;
        } catch (error) {
          console.error("Failed to update note position:", error);
          throw error;
        }
      },

      // Delete a note
      async deleteNote(workflowId: string, noteId: string): Promise<void> {
        try {
          await deleteMethod(`/workflow/${workflowId}/note/${noteId}`);
        } catch (error) {
          console.error("Failed to delete note:", error);
          throw error;
        }
      },

      // Copy nodes from one workflow to another
      async copyNodes(payload: {
        source_workflow_id: string;
        destination_workflow_id: string;
        type: "copy" | "cut";
        keep_connections: boolean;
        nodes: Array<{
          node_id: string;
          location?: { x: number; y: number };
        }>;
      }): Promise<any> {
        try {
          const response = await post<any, typeof payload>(
            "/workflow/nodes/copy",
            payload
          );
          return response.data;
        } catch (error) {
          console.error("Failed to copy nodes:", error);
          throw error;
        }
      },

      // Get webhook URL
      async getWebhookUrl(
        workflowId: string,
        nodeId: string
      ): Promise<{ url?: string; hash?: string; path?: string; note?: string }> {
        try {
          const response = await get<{ url?: string; hash?: string; path?: string; note?: string }>(
            `/workflow/${workflowId}/webhook/${nodeId}/url`
          );
          return response.data;
        } catch (error) {
          console.error("Error fetching webhook URL:", error);
          throw error;
        }
      },

      // Get webhook hash
      async getWebhookHash(
        workflowId: string,
        nodeId: string
      ): Promise<{ hash: string; workflow_id: string; node_id: string; url: string }> {
        try {
          const response = await get<{ hash: string; workflow_id: string; node_id: string; url: string }>(
            `/workflow/${workflowId}/webhook/${nodeId}/hash`
          );
          return response.data;
        } catch (error) {
          console.error("Error fetching webhook hash:", error);
          throw error;
        }
      },

      // Register webhook
      async registerWebhook(
        workflowId: string,
        nodeId: string,
        config: {
          path?: string;
          methods: string | string[];
          responseMode: "immediate" | "workflow";
          responseTimeout?: number;
          responseConfig?: {
            statusCode?: number;
            headers?: Record<string, string>;
            body?: any;
          };
        }
      ): Promise<any> {
        try {
          const response = await post<any, typeof config>(
            `/workflow/${workflowId}/webhook/${nodeId}/register`,
            config
          );
          return response.data;
        } catch (error) {
          console.error("Error registering webhook:", error);
          throw error;
        }
      },

      // Unregister webhook
      async unregisterWebhook(
        workflowId: string,
        nodeId: string
      ): Promise<{ success: boolean }> {
        try {
          const response = await post<{ success: boolean }, {}>(
            `/workflow/${workflowId}/webhook/${nodeId}/unregister`,
            {}
          );
          return response.data;
        } catch (error) {
          console.error("Error unregistering webhook:", error);
          throw error;
        }
      },

      // Generate workflow using AI
      async generateWorkflowWithAI(
        prompt: string,
        agentId: string,
        options?: {
          name?: string;
          description?: string;
          save?: boolean;
        }
      ): Promise<{
        workflow: {
          nodes: ApiWorkflowNode[];
          connections: ApiConnection[];
        };
        workflow_id?: string;
        status: string;
        message?: string;
      }> {
        try {
          const response = await post<
            {
              workflow: {
                nodes: ApiWorkflowNode[];
                connections: ApiConnection[];
              };
              workflow_id?: string;
              status: string;
              message?: string;
            },
            {
              prompt: string;
              name?: string;
              description?: string;
              save?: boolean;
              agent_id?: string;
            }
          >(
            `/workflow/ai-generate`,
            {
              prompt,
              name: options?.name,
              description: options?.description,
              save: options?.save ?? false,
              agent_id: options?.save ? agentId : undefined,
            }
          );
          return response.data;
        } catch (error) {
          console.error("Error generating workflow with AI:", error);
          throw error;
        }
      },
    }),
    [get, post, put, deleteMethod]
  );
};
