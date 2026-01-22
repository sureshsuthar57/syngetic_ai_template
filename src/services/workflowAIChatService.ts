import { useApiService } from "./useApiService";
import { useMemo } from "react";
import { ApiWorkflowNode, ApiConnection } from "@/types/workflow";

// Interface for workflow AI chat message
export interface WorkflowAIChatMessage {
  id?: string;
  conversation_id?: string;
  role: "user" | "assistant";
  content: string;
  created_at?: number;
}

// Interface for workflow AI chat conversation
export interface WorkflowAIChatConversation {
  id: string;
  conversation_id: string;
  workflow_id: string;
  agent_id: string;
  user_id: string;
  created_at: number;
  updated_at: number;
  summary?: string;
}

// Interface for checklist item
export interface WorkflowAIChatChecklistItem {
  item: string;
  completed: boolean;
  icon: string;
}

// Interface for change item
export interface WorkflowAIChatChangeItem {
  label: string;
  type: string;
  node_id: string;
}

export interface WorkflowAIChatConnectionChange {
  from: string;
  to: string;
}

// Interface for changes object
export interface WorkflowAIChatChanges {
  nodes_added?: WorkflowAIChatChangeItem[];
  nodes_removed?: WorkflowAIChatChangeItem[];
  nodes_modified?: WorkflowAIChatChangeItem[];
  connections_added?: WorkflowAIChatConnectionChange[];
  connections_removed?: WorkflowAIChatConnectionChange[];
}

// Interface for configuration warning
export interface WorkflowAIChatConfigurationWarning {
  node_id: string;
  node_label: string;
  node_type: string;
  message: string;
}

// Interface for chat response
export interface WorkflowAIChatResponse {
  status: string;
  conversation_id: string;
  workflow_id: string;
  message: string;
  checklist?: WorkflowAIChatChecklistItem[];
  summary?: string;
  whats_changed?: string[];
  changes?: WorkflowAIChatChanges;
  configuration_warnings?: WorkflowAIChatConfigurationWarning[];
  setup_instructions?: string[];
  workflow?: {
    nodes: ApiWorkflowNode[];
    connections: ApiConnection[];
    workflow_name?: string;
    workflow_description?: string;
  };
  deleted_connections?: ApiConnection[];
}

// Interface for conversation history response
export interface WorkflowAIChatHistoryResponse {
  conversation: WorkflowAIChatConversation;
  messages: WorkflowAIChatMessage[];
}

// Interface for conversations list response
export interface WorkflowAIChatConversationsResponse {
  conversations: WorkflowAIChatConversation[];
}

// Workflow AI Chat API service
export const useWorkflowAIChatAPI = () => {
  const { get, post } = useApiService();

  return useMemo(
    () => ({
      /**
       * Send a message to workflow AI chat
       */
      async sendMessage(
        workflowId: string,
        agentId: string,
        prompt: string,
        conversationId?: string | null
      ): Promise<WorkflowAIChatResponse> {
        try {
          const response = await post<
            WorkflowAIChatResponse,
            {
              prompt: string;
              conversation_id?: string;
            }
          >(
            `/workflow/${workflowId}/ai-chat?agent_id=${agentId}`,
            {
              prompt: prompt.trim(),
              ...(conversationId && { conversation_id: conversationId }),
            }
          );
          return response.data;
        } catch (error) {
          console.error("Error sending message to workflow AI chat:", error);
          throw error;
        }
      },

      /**
       * Get conversation history
       */
      async getHistory(
        workflowId: string,
        agentId: string,
        conversationId?: string | null
      ): Promise<WorkflowAIChatHistoryResponse> {
        try {
          let url = `/workflow/${workflowId}/ai-chat/history?agent_id=${agentId}`;
          if (conversationId) {
            url += `&conversation_id=${conversationId}`;
          }
          const response = await get<WorkflowAIChatHistoryResponse>(url);
          return response.data;
        } catch (error) {
          console.error("Error fetching workflow AI chat history:", error);
          throw error;
        }
      },

      /**
       * Get all conversations for a workflow
       */
      async getAllConversations(
        workflowId: string,
        agentId?: string | null
      ): Promise<WorkflowAIChatConversationsResponse> {
        try {
          let url = `/workflow/${workflowId}/ai-chat/conversations`;
          if (agentId) {
            url += `?agent_id=${agentId}`;
          }
          const response = await get<WorkflowAIChatConversationsResponse>(url);
          return response.data;
        } catch (error) {
          console.error("Error fetching workflow AI chat conversations:", error);
          throw error;
        }
      },
    }),
    [get, post]
  );
};

