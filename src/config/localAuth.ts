// Local Authentication Configuration
export const LOCAL_AUTH_CONFIG = {
    // Set this to true to enable local login (bypass Azure authentication)
    LOCAL_LOGIN: import.meta.env.VITE_LOCAL_LOGIN === 'true' || false,

    // Static user data for local development
    STATIC_USER: {
        userId: import.meta.env.VITE_LOCAL_USER_ID || "fe971cfe78a546f0842790cc11e62c73",
        userDetails: import.meta.env.VITE_LOCAL_USER_EMAIL || "hemant.solanki@freshcodes.net",
        userRoles: (import.meta.env.VITE_LOCAL_USER_ROLES || "anonymous,authenticated").split(','),
        identityProvider: import.meta.env.VITE_LOCAL_IDENTITY_PROVIDER || "aad",
        claims: [],
        name: import.meta.env.VITE_LOCAL_USER_NAME || "Hemant Solanki"
    }
};

// Helper function to check if local login is enabled
export const isLocalLoginEnabled = () => LOCAL_AUTH_CONFIG.LOCAL_LOGIN;

// Helper function to get static user data
export const getStaticUserData = () => LOCAL_AUTH_CONFIG.STATIC_USER;

// Helper function to get the static user data in Azure format
export const getStaticUserDataAsAzure = () => {
    const user = getStaticUserData();
    return {
        clientPrincipal: {
            userId: user.userId,
            userRoles: user.userRoles,
            claims: user.claims,
            identityProvider: user.identityProvider,
            userDetails: user.userDetails
        }
    };
};
