import { useApiService } from './useApiService';
import { useMemo } from 'react';

// Interface for API response message - EXACTLY as used in ChatInterface
export interface ApiMessage {
    id: string;
    content: string;
    role: 'user' | 'assistant';
    conversation_id: string;
    created_at?: number;
    response_id?: string;
    type: string;
    timestamp?: number;
    tts_summary?: string;
    files?: Array<{
        extension?: string;
        filename: string;
        path: string;
        size: number;
        type: string;
        uploaded_at?: string;
    }>;
    metadata?: Array<{
        data?: {
            chart?: {
                type: string;
            };
            plotOptions?: {
                column?: {
                    stacking?: string;
                };
            };
            series?: Array<{
                data: number[];
                name: string;
            }>;
            title?: {
                align?: string;
                text: string;
            };
            xAxis?: {
                categories: string[];
                crosshair?: string;
            };
            yAxis?: {
                title?: {
                    text: string;
                };
            };
        };
        type?: string;
    } | null>;
}

// Interface for API response conversation - EXACTLY as used in ChatInterface
export interface ApiConversation {
    _attachments: string;
    _etag: string;
    _rid: string;
    _self: string;
    _ts: number;
    agent_id: string;
    conversation_id: string;
    created_at: number;
    id: string;
    response_id: string;
    summary: string;
    type: string;
    updated_on: number;
    user_id: string;
}

// Interface for conversation with messages - EXACTLY as used in ChatInterface
export interface ApiConversationWithMessages {
    _attachments: string;
    _etag: string;
    _rid: string;
    _self: string;
    _ts: number;
    agent_id: string;
    conversation_id: string;
    created_at: number;
    id: string;
    messages: ApiMessage[];
    response_id: string;
    summary: string;
    type: string;
    updated_on: number;
    user_id: string;
}

// Interface for conversation list item - EXACTLY as used in ChatInterface
export interface ConversationListItem {
    id: string;
    title: string;
    lastMessage: string;
    timestamp: string;
    unread: number;
}

// Interface for sending message request - EXACTLY as used in ChatInterface
export interface SendMessageRequest {
    conversation_id: string;
    body: {
        previous_response_id: string | null;
        input: Array<{ role: "user"; content: string }>;
    };
}

// Interface for chat response - EXACTLY as used in ChatInterface
export interface ChatResponse {
    response_id?: string;
    responses?: ApiMessage[];
}

// Chat API service - using the EXACT same structure and endpoints
export const useChatService = () => {
    const { get, post, delete: deleteRequest } = useApiService();

    const chatService = useMemo(() => ({
        // Get conversations for an agent - EXACT same endpoint and response
        async getConversations(agentId: string): Promise<ApiConversation[]> {
            try {
                const response = await get<ApiConversation[]>(`/conversations/${agentId}`);
                return response.data;
            } catch (error) {
                console.error('Error fetching conversations:', error);
                throw error;
            }
        },

        // Get messages for a conversation - EXACT same endpoint and response
        async getMessages(conversationId: string): Promise<ApiConversationWithMessages> {
            try {
                const response = await get<ApiConversationWithMessages>(`/conversation/${conversationId}`);
                return response.data;
            } catch (error) {
                console.error('Error fetching messages:', error);
                throw error;
            }
        },

        // Send a message to chat - EXACT same endpoint and request structure
        async sendMessage(agentId: string, messageData: SendMessageRequest): Promise<ChatResponse> {
            try {
                const response = await post<ChatResponse>(`/agent/${agentId}/chat`, messageData);
                return response.data;
            } catch (error) {
                console.error('Error sending message:', error);
                throw error;
            }
        },

        // Create a new conversation - EXACT same endpoint
        async createConversation(agentId: string): Promise<void> {
            try {
                await post(`/conversation/${agentId}`, {});
            } catch (error) {
                console.error('Error creating conversation:', error);
                throw error;
            }
        },

        // Delete a conversation - EXACT same endpoint
        async deleteConversation(conversationId: string): Promise<void> {
            try {
                await deleteRequest(`/conversation/${conversationId}`);
            } catch (error) {
                console.error('Error deleting conversation:', error);
                throw error;
            }
        }
    }), [get, post, deleteRequest]);

    return chatService;
};
