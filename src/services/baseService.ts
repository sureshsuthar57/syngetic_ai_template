import axios from "axios";
import { useAuth } from "@/hooks/useAuth";
import { isLocalLoginEnabled, getStaticUserData } from "@/config/localAuth";
import { API_CONFIG } from "@/config/env";

// API Configuration
const API_BASE_URL = API_CONFIG.BASE_URL;
const REQUEST_HEADER_AUTH_KEY = "Authorization";
const TOKEN_TYPE = "Bearer";

// Unauthorized status codes
const unauthorizedCode = [401, 403];

// Create axios instance
const BaseService = axios.create({
  timeout: API_CONFIG.TIMEOUT,
  baseURL: API_BASE_URL,
  retry: 3, // Number of retries
  retryDelay: 1000, // Delay between retries
});

// Request interceptor
BaseService.interceptors.request.use(
  (config) => {
    // Get authentication details from useAuth hook or local config
    const authHeaders = getAuthHeaders();

    if (authHeaders) {
      config.headers[REQUEST_HEADER_AUTH_KEY] = authHeaders.authorization;
      config.headers["x-user-email"] = authHeaders.userEmail;
      config.headers["x-user-external-id"] = authHeaders.userId;
      config.headers["x-user-id"] = authHeaders.userId;
      config.headers["x-user-roles"] = "authenticated";
    } else if (isLocalLoginEnabled()) {
      // Use local authentication headers when local login is enabled
      const staticUser = getStaticUserData();
      config.headers[REQUEST_HEADER_AUTH_KEY] = `${TOKEN_TYPE} local-dev-token`;
      config.headers["x-user-email"] = staticUser.userDetails;
      config.headers["x-user-external-id"] = staticUser.userId;
      config.headers["x-user-id"] = staticUser.userId;
      config.headers["x-user-roles"] = staticUser.userRoles.join(",");
    }

    // Add content type header
    // config.headers["Content-Type"] = "application/json";

    // Add ngrok skip warning header if needed
    config.headers["ngrok-skip-browser-warning"] = "true";

    return config;
  },
  (error) => {
    console.error("Request error:", error);
    return Promise.reject(error);
  }
);

// Response interceptor
BaseService.interceptors.response.use(
  (response) => {
    // Logging response data
    console.log("Response:", response.status, response.data);
    return response;
  },
  (error) => {
    const { response } = error;
    // Logging response error
    console.error(
      "Response error:",
      error?.message,
      response?.status,
      response?.data
    );

    // Enhanced error handling for network issues
    if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
      console.error("Network connectivity issue detected. Possible causes:");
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
        console.log(
          `Retrying request in ${config.retryDelay}ms... (${config.retry} attempts left)`
        );

        return new Promise((resolve) => {
          setTimeout(() => {
            resolve(BaseService(config));
          }, config.retryDelay);
        });
      }
    }

    if (response && unauthorizedCode.includes(response.status)) {
      // Handle unauthorized access
      console.warn("Unauthorized access - user may need to re-authenticate");
      // You can dispatch logout action here if needed
    }

    return Promise.reject(error);
  }
);

// Helper function to get authentication headers
// This will be called from components that have access to useAuth
export const getAuthHeaders = () => {
  // This function should be called from within a React component
  // where useAuth hook is available
  return null; // Will be overridden by the calling component
};

// Function to set auth headers (called from components)
export const setAuthHeaders = (
  token: string,
  userEmail: string,
  userId: string
) => {
  BaseService.defaults.headers.common[
    REQUEST_HEADER_AUTH_KEY
  ] = `${TOKEN_TYPE} ${token}`;
  BaseService.defaults.headers.common["x-user-email"] = userEmail;
  BaseService.defaults.headers.common["x-user-external-id"] = userId;
  BaseService.defaults.headers.common["x-user-id"] = userId;
  BaseService.defaults.headers.common["x-user-roles"] = "authenticated";
};

// Function to set local auth headers (for local development)
export const setLocalAuthHeaders = () => {
  if (isLocalLoginEnabled()) {
    const staticUser = getStaticUserData();
    BaseService.defaults.headers.common[
      REQUEST_HEADER_AUTH_KEY
    ] = `${TOKEN_TYPE} local-dev-token`;
    BaseService.defaults.headers.common["x-user-email"] =
      staticUser.userDetails;
    BaseService.defaults.headers.common["x-user-external-id"] =
      staticUser.userId;
    BaseService.defaults.headers.common["x-user-id"] = staticUser.userId;
    BaseService.defaults.headers.common["x-user-roles"] =
      staticUser.userRoles.join(",");
  }
};

export default BaseService;
