import { User } from '../store/slices/authSlice';
import { getStaticUserData, isLocalLoginEnabled } from '../config/localAuth';

// [SWA AUTH - DEPRECATED] Azure SWA Authentication types
interface AzureAuthResponse {
    user: User;
    token: string;
}

// Google OAuth User Profile from Google API
interface GoogleUserProfile {
    sub: string; // Google user ID
    email: string;
    name: string;
    picture?: string;
    email_verified?: boolean;
}

// interface AzureClientPrincipal {
//     userId: string;
//     userDetails: string;
//     userRoles: string[];
//     identityProvider: string;
//     claims?: { [key: string]: string };
// }

// interface AzureAuthData {
//     clientPrincipal: AzureClientPrincipal | null;
// }

// Fetch Google user profile using access token
export const fetchGoogleUserProfile = async (accessToken: string): Promise<GoogleUserProfile> => {
    const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: {
            'Authorization': `Bearer ${accessToken}`,
        },
    });

    if (!response.ok) {
        throw new Error(`Failed to fetch Google user profile: ${response.statusText}`);
    }

    return response.json();
};

// [SWA AUTH - DEPRECATED] Azure SWA Authentication API
export const authAPI = {
    // [SWA AUTH - DEPRECATED] Check current authentication status using provided getUser function
    async checkAuth(): Promise<AzureAuthResponse | null> {
        try {
            // Check if local login is enabled
            if (isLocalLoginEnabled()) {
                console.log("Local login enabled - using static user data");
                const staticUser = getStaticUserData();
                return {
                    user: {
                        id: staticUser.userId,
                        email: staticUser.userDetails,
                        name: staticUser.name,
                        picture: `https://ui-avatars.com/api/?name=${encodeURIComponent(staticUser.name)}&background=0D8ABC&color=fff`,
                        googleId: staticUser.userId
                    },
                    token: 'local-dev-token'
                };
            }
            // Regular Azure authentication flow
            const response = await fetch('/.auth/me');
            const data = await response.json();
            console.log("User Info:", data);
            if (data.clientPrincipal) {
                const user = data.clientPrincipal;
                return {
                    user: {
                        id: user.userId,
                        email: user.userDetails,
                        name: user.claims?.name || user.userDetails,
                        picture: user.claims?.picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.userDetails)}&background=0D8ABC&color=fff`,
                        googleId: user.userId // Keep this for compatibility, but it's now Azure ID
                    },
                    token: 'azure-swa-token' // Azure SWA handles tokens internally
                };
            }
            return null;
        } catch (error) {
            console.error('Error checking auth:', error);

            // If local login is enabled and there's an error, fall back to static user
            if (isLocalLoginEnabled()) {
                console.log("Falling back to local login due to error");
                const staticUser = getStaticUserData();

                return {
                    user: {
                        id: staticUser.userId,
                        email: staticUser.userDetails,
                        name: staticUser.name,
                        picture: `https://ui-avatars.com/api/?name=${encodeURIComponent(staticUser.name)}&background=0D8ABC&color=fff`,
                        googleId: staticUser.userId
                    },
                    token: 'local-dev-token'
                };
            }

            return null;
        }
    },

    // [SWA AUTH - DEPRECATED] Login with Google (old SWA redirect method)
    loginWithGoogle(): void {
        if (isLocalLoginEnabled()) {
            console.log("Local login enabled - redirecting to dashboard");
            window.location.href = '/dashboard';
            return;
        }

        // [SWA AUTH - DEPRECATED] Old SWA redirect - replaced by Google OAuth popup
        // window.location.href = '/.auth/login/google?post_login_redirect_uri=' + window.location.origin + '/dashboard';
        console.warn('loginWithGoogle() is deprecated. Use Google OAuth popup instead.');
    },

    // [SWA AUTH - DEPRECATED] Login with Azure AD
    loginWithAzureAD(): void {
        if (isLocalLoginEnabled()) {
            console.log("Local login enabled - redirecting to dashboard");
            window.location.href = '/dashboard';
            return;
        }

        // [SWA AUTH - DEPRECATED] Old SWA redirect
        // window.location.href = '/.auth/login/aad?post_login_redirect_uri=' + window.location.origin + '/dashboard';
        console.warn('loginWithAzureAD() is deprecated.');
    },

    // [SWA AUTH - DEPRECATED] Login with GitHub (alternative provider)
    loginWithGitHub(): void {
        if (isLocalLoginEnabled()) {
            console.log("Local login enabled - redirecting to dashboard");
            window.location.href = '/dashboard';
            return;
        }

        // [SWA AUTH - DEPRECATED] Old SWA redirect
        // window.location.href = '/.auth/login/github?post_login_redirect_uri=' + window.location.origin + '/dashboard';
        console.warn('loginWithGitHub() is deprecated.');
    },

    // Logout (works for both SWA and Google OAuth)
    async logout(): Promise<void> {
        if (isLocalLoginEnabled()) {
            console.log("Local login enabled - redirecting to home");
            window.location.replace('/');
            return;
        }

        // [SWA AUTH - DEPRECATED] Old SWA logout redirect
        // window.location.replace('/.auth/logout?post_logout_redirect_uri=' + window.location.origin);
        // For Google OAuth, we just clear local storage (handled in authSlice)
        console.log('Logging out (Google OAuth - clearing local session)');
    }
};