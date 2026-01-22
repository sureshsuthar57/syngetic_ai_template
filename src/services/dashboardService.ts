import { useApiService } from './useApiService';
import { useUserService } from './userService';
import { useAuth } from '@/hooks/useAuth';
import { useMemo } from 'react';

// Interface for Agent data
export interface Agent {
    agent_id: string;
    id?: string;
    name: string;
    description: string;
    instructions: string;
    model: string;
    temperature: number;
    max_tokens: number;
    top_p: number;
    frequency_penalty: number;
    presence_penalty: number;
    response_format: string;
    tools?: [];
    workflows: string[];
    avatar?: string | null;
    status?: string;
    files?: [];
    conversations?: [];
    users?: [];
    tool_choice: string;
    parallel_tool_calls: boolean;
    user_id: string;
    created_at: string;
    updated_at: string;
}

// Interface for creating/updating agents
export interface CreateAgentRequest {
    name: string;
    description: string;
    instructions: string;
    model: string;
    temperature: number;
    max_tokens: number;
    top_p: number;
    frequency_penalty: number;
    presence_penalty: number;
    response_format: string;
    tools?: [];
    tool_choice: string;
    parallel_tool_calls: boolean;
}

// Dashboard/Agent API service
export const useDashboardService = () => {
    const { get, post, put, delete: deleteRequest } = useApiService();
    const userService = useUserService();
    const { user } = useAuth();

    const dashboardService = useMemo(() => ({
        // Get all agents
        async getAgents(): Promise<Agent[]> {
            try {
                const response = await get<Agent[]>('/agents');
                return response.data;
            } catch (error) {
                console.error('Error fetching agents:', error);
                throw error;
            }
        },

        // Get a specific agent by ID
        async getAgent(agentId: string): Promise<Agent> {
            try {
                const response = await get<Agent>(`/agent/${agentId}`);
                return response.data;
            } catch (error) {
                console.error('Error fetching agent:', error);
                throw error;
            }
        },

        // Create a new agent
        async createAgent(agentData: CreateAgentRequest): Promise<Agent> {
            try {
                const response = await post<Agent, CreateAgentRequest>('/agent', agentData);
                const createdAgent = response.data;

                // After successful agent creation, add agent to user using current logged-in user's ID from Redux
                if (createdAgent.agent_id && user?.id) {
                    try {
                        await userService.addAgentToUser(user.email, createdAgent.agent_id);
                    } catch (addError) {
                        console.error('Error adding agent to user:', addError);
                        // Don't throw here - agent was created successfully, just log the error
                    }
                }

                // Fetch and return the full agent details
                // const fullAgentResponse = await get<Agent>(`/agent/${createdAgent.agent_id}`);
                return response.data;
            } catch (error) {
                console.error('Error creating agent:', error);
                throw error;
            }
        },

        // Update an existing agent
        async updateAgent(agentId: string, agentData: Partial<CreateAgentRequest>): Promise<Agent> {
            try {
                const response = await put<Agent, Partial<CreateAgentRequest>>(`/agent/${agentId}`, agentData);
                return response.data;
            } catch (error) {
                console.error('Error updating agent:', error);
                throw error;
            }
        },

        // Delete an agent
        async deleteAgent(agentId: string): Promise<void> {
            try {
                await deleteRequest(`/agent/${agentId}`);
            } catch (error) {
                console.error('Error deleting agent:', error);
                throw error;
            }
        }
    }), [get, post, put, deleteRequest, userService, user]);

    return dashboardService;
};
