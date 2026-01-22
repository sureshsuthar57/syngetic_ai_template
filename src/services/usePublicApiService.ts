import { useCallback, useEffect } from 'react';
import PublicApiService, { setPublicAuthHeaders } from './publicApiService';

// Custom hook that provides public API service with username-based headers
export const usePublicApiService = (username?: string) => {
    // Set auth headers when username is provided
    useEffect(() => {
        if (username) {
            setPublicAuthHeaders(username);
        }
    }, [username]);
    // Wrapper functions for public API calls
    const publicGet = useCallback(async <T = unknown>(
        url: string,
        config?: any
    ) => {
        return PublicApiService.get<T>(url, config);
    }, []);

    const publicPost = useCallback(async <T = unknown, R = unknown>(
        url: string,
        data?: R,
        config?: any
    ) => {
        return PublicApiService.post<T, R>(url, data, config);
    }, []);

    const publicPut = useCallback(async <T = unknown, R = unknown>(
        url: string,
        data?: R,
        config?: any
    ) => {
        return PublicApiService.put<T, R>(url, data, config);
    }, []);

    const publicDelete = useCallback(async <T = unknown>(
        url: string,
        config?: any
    ) => {
        return PublicApiService.delete<T>(url, config);
    }, []);

    const publicPatch = useCallback(async <T = unknown, R = unknown>(
        url: string,
        data?: R,
        config?: any
    ) => {
        return PublicApiService.patch<T, R>(url, data, config);
    }, []);

    return {
        // Public API methods (no authentication required)
        get: publicGet,
        post: publicPost,
        put: publicPut,
        delete: publicDelete,
        patch: publicPatch,
    };
};
