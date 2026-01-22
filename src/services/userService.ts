import { useApiService } from './useApiService';
import { useMemo } from 'react';

// Interface for API response user - EXACTLY as used in UserManager
export interface ApiUser {
    _attachments: string;
    _etag: string;
    _rid: string;
    _self: string;
    _ts: number;
    agents: string[];
    display_name: string;
    email: string;
    id: string;
    type: string;
    user_id: string;
}

// Interface for combined user structure - EXACTLY as used in UserManager
export interface CombinedUser {
    id: string;
    name: string;
    email: string;
    role: "admin" | "member";
    status: "active" | "inactive" | "pending";
    avatar: string;
    joinDate: string;
    lastActive: string;
    isApiUser: boolean;
    originalApiUser?: ApiUser;
}

// User API service - using the EXACT same structure and endpoints
export const useUserService = () => {
    const { get, post, delete: deleteRequest } = useApiService();

    const userService = useMemo(() => ({
        // Get users for a specific agent - EXACT same endpoint and response
        async getAgentUsers(agentId: string): Promise<ApiUser[]> {
            try {
                const response = await get<ApiUser[]>(`/agent/${agentId}/users`);
                return response.data;
            } catch (error) {
                console.error('Error fetching agent users:', error);
                throw error;
            }
        },

        // Get all users (for invitation purposes) - EXACT same endpoint and response
        async getAllUsers(): Promise<ApiUser[]> {
            try {
                const response = await get<ApiUser[]>('/users');
                return response.data;
            } catch (error) {
                console.error('Error fetching all users:', error);
                throw error;
            }
        },

        // Invite a user to an agent - EXACT same endpoint and request structure
        async inviteUserToAgent(userId: string, agentId: string): Promise<boolean> {
            try {
                await post(`/user/${encodeURIComponent(userId)}/agent/${agentId}`, {});
                return true;
            } catch (error) {
                console.error('Error inviting user to agent:', error);
                throw error;
            }
        },

        // Invite multiple users to an agent - EXACT same logic as UserManager
        async inviteUsersToAgent(userIds: string[], agentId: string): Promise<{ success: string[], failed: string[] }> {
            try {
                const results = await Promise.allSettled(
                    userIds.map(userId => this.inviteUserToAgent(userId, agentId))
                );

                const success: string[] = [];
                const failed: string[] = [];

                results.forEach((result, index) => {
                    if (result.status === 'fulfilled') {
                        success.push(userIds[index]);
                    } else {
                        failed.push(userIds[index]);
                    }
                });

                return { success, failed };
            } catch (error) {
                console.error('Error inviting users to agent:', error);
                throw error;
            }
        },

        // Remove a user from an agent - EXACT same endpoint and request structure
        async removeUserFromAgent(userEmail: string, agentId: string): Promise<void> {
            try {
                await deleteRequest(`/user/${encodeURIComponent(userEmail)}/agent/${agentId}`);
            } catch (error) {
                console.error('Error removing user from agent:', error);
                throw error;
            }
        },

        // Add agent to user - POST /user/<user_id>/agent/<agent_id> with empty JSON body
        async addAgentToUser(userId: string, agentId: string): Promise<void> {
            try {
                await post(`/user/${encodeURIComponent(userId)}/agent/${agentId}`, {});
            } catch (error) {
                console.error('Error adding agent to user:', error);
                throw error;
            }
        }
    }), [get, post, deleteRequest]);

    return userService;
};
