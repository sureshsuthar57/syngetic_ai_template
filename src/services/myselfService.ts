import { API_CONFIG } from '@/config/env';

// Calls GET /user/myself with ONLY x-user-email header.
// If email param is not provided, it will attempt to read from persisted Redux state in localStorage.
export async function getMyself(email?: string): Promise<unknown> {
    let resolvedEmail = email;

    // Fallback: read email from persisted Redux auth state (redux-persist stores under 'persist:auth')
    if (!resolvedEmail) {
        try {
            const persisted = localStorage.getItem('persist:auth');
            if (persisted) {
                const parsed = JSON.parse(persisted);
                const userStr = parsed?.user;
                if (userStr) {
                    const user = JSON.parse(userStr);
                    resolvedEmail = user?.email;
                }
            }
        } catch {
            // ignore parse errors; will throw if email still missing
        }
    }

    if (!resolvedEmail) {
        throw new Error('User email not available for /user/myself');
    }

    const url = `${API_CONFIG.BASE_URL}/user/myself`;

    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'x-user-email': resolvedEmail,
        },
    });

    if (!response.ok) {
        const message = await response.text().catch(() => '');
        const error = new Error(message || `Request failed with status ${response.status}`) as Error & { status?: number };
        (error as any).status = response.status;
        throw error;
    }

    return response.json();
}

export default {
    getMyself,
};



