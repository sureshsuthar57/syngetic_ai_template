// Environment configuration
export const getEnvVar = (key: string, fallback?: string): string => {
  if (typeof window !== 'undefined') {
    // Client-side: check for VITE_ prefixed variables
    const viteKey = key.startsWith('VITE_') ? key : `VITE_${key}`;
    return import.meta.env[viteKey] || fallback || '';
  }

  // Server-side: check process.env
  return process.env[key] || fallback || '';
};

// API Configuration
export const API_CONFIG = {
  BASE_URL: getEnvVar('API_URL', 'https://cynthetixapi-fha0fdd0eacee4cp.westus-01.azurewebsites.net'),
  TIMEOUT: parseInt(getEnvVar('SERVER_API_TIMEOUT', '300000'), 10),
  APP_NAME: getEnvVar('APP_NAME', 'Agent Nexus'),
  APP_URL: getEnvVar('APP_URL', 'http://localhost:3000'),
  ENABLE_AGENT_GRAPHICS: getEnvVar('ENABLE_AGENT_GRAPHICS', 'true') === 'true',
};

// Vite-specific environment variables
export const VITE_CONFIG = {
  ENABLE_AGENT_GRAPHICS: getEnvVar('VITE_ENABLE_AGENT_GRAPHICS', 'true') === 'true',
  LOCAL_LOGIN: getEnvVar('VITE_LOCAL_LOGIN', 'false') === 'true',
  LOCAL_USER_ID: getEnvVar('VITE_LOCAL_USER_ID', ''),
  LOCAL_USER_EMAIL: getEnvVar('VITE_LOCAL_USER_EMAIL', ''),
  LOCAL_USER_NAME: getEnvVar('VITE_LOCAL_USER_NAME', ''),
  LOCAL_USER_ROLES: getEnvVar('VITE_LOCAL_USER_ROLES', ''),
  LOCAL_IDENTITY_PROVIDER: getEnvVar('VITE_LOCAL_IDENTITY_PROVIDER', ''),
};