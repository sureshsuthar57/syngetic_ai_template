import axios from "axios";
import { API_CONFIG } from "@/config/env";

// API Configuration
const API_BASE_URL = API_CONFIG.BASE_URL;
const REQUEST_HEADER_AUTH_KEY = "Authorization";

// Create axios instance for public API calls
const PublicApiService = axios.create({
    timeout: API_CONFIG.TIMEOUT,
    baseURL: API_BASE_URL,
    retry: 3,
    retryDelay: 1000,
});

// Function to generate random ID
const generateRandomId = () => {
    return Math.random().toString(36).substring(2, 18);
};

// Function to set public auth headers with username
export const setPublicAuthHeaders = (username: string) => {
    const randomId = generateRandomId();
    PublicApiService.defaults.headers.common[REQUEST_HEADER_AUTH_KEY] = 'Bearer azure-swa-token';
    PublicApiService.defaults.headers.common['x-user-email'] = username;
    PublicApiService.defaults.headers.common['x-user-external-id'] = randomId;
    PublicApiService.defaults.headers.common['x-user-id'] = randomId;
    PublicApiService.defaults.headers.common['x-user-roles'] = 'authenticated';
};

// Request interceptor for public API calls
PublicApiService.interceptors.request.use(
    (config) => {
        // Add content type header
        config.headers['Content-Type'] = 'application/json';

        // Add ngrok skip warning header if needed
        config.headers["ngrok-skip-browser-warning"] = "true";

        return config;
    },
    (error) => {
        console.error("Public API request error:", error);
        return Promise.reject(error);
    }
);

// Response interceptor for public API calls
PublicApiService.interceptors.response.use(
    (response) => {
        console.log("Public API response:", response.status, response.data);
        return response;
    },
    (error) => {
        const { response } = error;
        console.error(
            "Public API response error:",
            error?.message,
            response?.status,
            response?.data
        );

        // Enhanced error handling for network issues
        if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
            console.error("Network connectivity issue detected for public API:");
            console.error("1. API server is down or unreachable");
            console.error("2. CORS policy blocking the request");
            console.error("3. Network connectivity problems");
            console.error("4. Firewall or proxy blocking the request");
            console.error("Current API URL:", API_BASE_URL);

            // Add retry logic for network errors
            const config = error.config;
            if (config && !config._retry && config.retry > 0) {
                config._retry = true;
                config.retry--;
                console.log(`Retrying public API request in ${config.retryDelay}ms... (${config.retry} attempts left)`);

                return new Promise((resolve) => {
                    setTimeout(() => {
                        resolve(PublicApiService(config));
                    }, config.retryDelay);
                });
            }
        }

        return Promise.reject(error);
    }
);

// Public API service methods
const PublicApiServiceMethods = {
    // GET request helper
    async get<Response = unknown>(url: string, config?: any): Promise<{ data: Response }> {
        const response = await PublicApiService.get(url, config);
        return { data: response.data };
    },

    // POST request helper
    async post<Response = unknown, Request = Record<string, unknown>>(
        url: string,
        data?: Request,
        config?: any
    ): Promise<{ data: Response }> {
        const response = await PublicApiService.post(url, data, config);
        return { data: response.data };
    },

    // PUT request helper
    async put<Response = unknown, Request = Record<string, unknown>>(
        url: string,
        data?: Request,
        config?: any
    ): Promise<{ data: Response }> {
        const response = await PublicApiService.put(url, data, config);
        return { data: response.data };
    },

    // DELETE request helper
    async delete<Response = unknown>(url: string, config?: any): Promise<{ data: Response }> {
        const response = await PublicApiService.delete(url, config);
        return { data: response.data };
    },

    // PATCH request helper
    async patch<Response = unknown, Request = Record<string, unknown>>(
        url: string,
        data?: Request,
        config?: any
    ): Promise<{ data: Response }> {
        const response = await PublicApiService.patch(url, data, config);
        return { data: response.data };
    },
};

export default PublicApiServiceMethods;
