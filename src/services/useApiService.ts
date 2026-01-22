import { useCallback, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import ApiService from './apiService';
import { setAuthHeaders } from './baseService';

// Custom hook that provides authenticated API service
export const useApiService = () => {
    const { user, token, isAuthenticated } = useAuth();

    // Set auth headers whenever authentication changes
    useEffect(() => {
        if (isAuthenticated && token && user) {
            setAuthHeaders(token, user.email, user.id);
        }
    }, [isAuthenticated, token, user]);

    // Wrapper functions that ensure authentication is available
    const authenticatedGet = useCallback(async <T = unknown>(
        url: string,
        config?: never
    ) => {
        if (!isAuthenticated || !token || !user) {
            throw new Error('User not authenticated');
        }

        // Ensure headers are set before making the request
        setAuthHeaders(token, user.email, user.id);

        return ApiService.get<T>(url, config);
    }, [isAuthenticated, token, user]);

    const authenticatedPost = useCallback(async <T = unknown, R = unknown>(
        url: string,
        data?: R,
        config?: any
    ) => {
        if (!isAuthenticated || !token || !user) {
            throw new Error('User not authenticated');
        }

        // Ensure headers are set before making the request
        setAuthHeaders(token, user.email, user.id);

        return ApiService.post<T, R>(url, data, config);
    }, [isAuthenticated, token, user]);

    const authenticatedPut = useCallback(async <T = unknown, R = unknown>(
        url: string,
        data?: R,
        config?: any
    ) => {
        if (!isAuthenticated || !token || !user) {
            throw new Error('User not authenticated');
        }

        // Ensure headers are set before making the request
        setAuthHeaders(token, user.email, user.id);

        return ApiService.put<T, R>(url, data, config);
    }, [isAuthenticated, token, user]);

    const authenticatedDelete = useCallback(async <T = unknown>(
        url: string,
        config?: any
    ) => {
        if (!isAuthenticated || !token || !user) {
            throw new Error('User not authenticated');
        }

        // Ensure headers are set before making the request
        setAuthHeaders(token, user.email, user.id);

        return ApiService.delete<T>(url, config);
    }, [isAuthenticated, token, user]);

    const authenticatedPatch = useCallback(async <T = unknown, R = unknown>(
        url: string,
        data?: R,
        config?: any
    ) => {
        if (!isAuthenticated || !token || !user) {
            throw new Error('User not authenticated');
        }

        // Ensure headers are set before making the request
        setAuthHeaders(token, user.email, user.id);

        return ApiService.patch<T, R>(url, data, config);
    }, [isAuthenticated, token, user]);

    return {
        // Raw API service (use with caution - no auth headers)
        apiService: ApiService,

        // Authenticated methods
        get: authenticatedGet,
        post: authenticatedPost,
        put: authenticatedPut,
        delete: authenticatedDelete,
        patch: authenticatedPatch,

        // Authentication status
        isAuthenticated,
        user,
        token,
    };
};
