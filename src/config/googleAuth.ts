import { getEnvVar } from './env';

// Google OAuth Configuration
// Get Google Client ID from environment variable (VITE_GOOGLE_CLIENT_ID)
export const GOOGLE_CLIENT_ID = getEnvVar('GOOGLE_CLIENT_ID', '');

if (!GOOGLE_CLIENT_ID) {
  console.warn('Google Client ID is not configured. Please set VITE_GOOGLE_CLIENT_ID in your environment variables.');
}

// Google OAuth scopes
export const GOOGLE_SCOPES = [
  'openid',
  'profile', 
  'email'
];

// Initialize Google Identity Services
export const initializeGoogleAuth = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Window not available'));
      return;
    }

    if (!GOOGLE_CLIENT_ID) {
      reject(new Error('Google Client ID is not configured'));
      return;
    }

    // Check if Google Identity Services script is already loaded
    if (window.google?.accounts) {
      resolve();
      return;
    }

    // Load Google Identity Services script
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    
    script.onload = () => {
      // Wait for google object to be available
      const checkGoogle = setInterval(() => {
        if (window.google?.accounts) {
          clearInterval(checkGoogle);
          resolve();
        }
      }, 100);
      
      // Timeout after 10 seconds
      setTimeout(() => {
        clearInterval(checkGoogle);
        reject(new Error('Google Identity Services failed to load'));
      }, 10000);
    };
    
    script.onerror = () => {
      reject(new Error('Failed to load Google Identity Services'));
    };

    document.head.appendChild(script);
  });
};

// Trigger Google OAuth login popup and return access token
export const triggerGoogleLogin = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error('Google Identity Services not initialized. Call initializeGoogleAuth() first.'));
      return;
    }

    if (!GOOGLE_CLIENT_ID) {
      reject(new Error('Google Client ID is not configured'));
      return;
    }

    // Initialize token client
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: GOOGLE_SCOPES.join(' '),
      callback: (response: any) => {
        if (response.error) {
          reject(new Error(response.error || 'Google login failed'));
          return;
        }
        if (response.access_token) {
          resolve(response.access_token);
        } else {
          reject(new Error('No access token received from Google'));
        }
      },
    });

    // Request access token (opens popup)
    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
};

// Declare global types for Google Identity Services
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: any) => void;
          prompt: (callback?: (notification: any) => void) => void;
          renderButton: (element: HTMLElement, config: any) => void;
          disableAutoSelect: () => void;
        };
        oauth2: {
          initTokenClient: (config: any) => any;
        };
      };
    };
  }
}