import { useCallback } from 'react';
import axios from 'axios';
import { API_CONFIG } from '@/config/env';

// Create axios instance for external API calls (no authentication)
const ExternalApiService = axios.create({
    timeout: API_CONFIG.TIMEOUT,
    baseURL: API_CONFIG.BASE_URL,
    retry: 3,
    retryDelay: 1000,
});

// Request interceptor for external API calls
ExternalApiService.interceptors.request.use(
    (config) => {
        // Add content type header
        // Add ngrok skip warning header if needed
        config.headers["ngrok-skip-browser-warning"] = "true";
        return config;
    },
    (error) => {
        console.error("External API request error:", error);
        return Promise.reject(error);
    }
);

// Response interceptor for external API calls
ExternalApiService.interceptors.response.use(
    (response) => {
        console.log("External API response:", response.status, response.data);
        return response;
    },
    (error) => {
        const { response } = error;
        console.error(
            "External API response error:",
            error?.message,
            response?.status,
            response?.data
        );
        return Promise.reject(error);
    }
);

// Function to set user email header
export const setExternalUserEmail = (username: string) => {
    ExternalApiService.defaults.headers.common['x-user-email'] = username;
};

// External API service methods
const ExternalApiServiceMethods = {
    // GET request helper
    async get<Response = unknown>(url: string, config?: any): Promise<{ data: Response }> {
        const response = await ExternalApiService.get(url, config);
        return { data: response.data };
    },

    // POST request helper
    async post<Response = unknown, Request = Record<string, unknown>>(
        url: string,
        data?: Request,
        config?: any
    ): Promise<{ data: Response }> {
        const response = await ExternalApiService.post(url, data, config);
        return { data: response.data };
    },

    // PUT request helper
    async put<Response = unknown, Request = Record<string, unknown>>(
        url: string,
        data?: Request,
        config?: any
    ): Promise<{ data: Response }> {
        const response = await ExternalApiService.put(url, data, config);
        return { data: response.data };
    },

    // DELETE request helper
    async delete<Response = unknown>(url: string, config?: any): Promise<{ data: Response }> {
        const response = await ExternalApiService.delete(url, config);
        return { data: response.data };
    },

    // PATCH request helper
    async patch<Response = unknown, Request = Record<string, unknown>>(
        url: string,
        data?: Request,
        config?: any
    ): Promise<{ data: Response }> {
        const response = await ExternalApiService.patch(url, data, config);
        return { data: response.data };
    },
};

// Custom hook that provides external API service (no authentication)
export const useExternalApiService = (username?: string) => {
    // Set user email header when username is provided
    if (username) {
        setExternalUserEmail(username);
    }

    // Wrapper functions for external API calls
    const externalGet = useCallback(async <T = unknown>(
        url: string,
        config?: any
    ) => {
        return ExternalApiServiceMethods.get<T>(url, config);
    }, []);

    const externalPost = useCallback(async <T = unknown, R = unknown>(
        url: string,
        data?: R,
        config?: any
    ) => {
        return ExternalApiServiceMethods.post<T, R>(url, data, config);
    }, []);

    const externalPut = useCallback(async <T = unknown, R = unknown>(
        url: string,
        data?: R,
        config?: any
    ) => {
        return ExternalApiServiceMethods.put<T, R>(url, data, config);
    }, []);

    const externalDelete = useCallback(async <T = unknown>(
        url: string,
        config?: any
    ) => {
        return ExternalApiServiceMethods.delete<T>(url, config);
    }, []);

    const externalPatch = useCallback(async <T = unknown, R = unknown>(
        url: string,
        data?: R,
        config?: any
    ) => {
        return ExternalApiServiceMethods.patch<T, R>(url, data, config);
    }, []);

    return {
        // External API methods (no authentication required)
        get: externalGet,
        post: externalPost,
        put: externalPut,
        delete: externalDelete,
        patch: externalPatch,
    };
};
