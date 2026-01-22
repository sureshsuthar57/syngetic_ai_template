import { useParams, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useExternalApiService } from '../services/useExternalApiService';
import SharedWorkflowManager from '../components/SharedWorkflowManager';
import { Workflow } from 'lucide-react';

const SharedWorkflowsPage = () => {
    const { agentId, username } = useParams<{ agentId: string; username: string }>();
    const [isValidating, setIsValidating] = useState(true);
    const [isValid, setIsValid] = useState(false);
    const { get } = useExternalApiService(username);

    useEffect(() => {
        const validateAccess = async () => {
            // Check if username is present
            if (!username) {
                setIsValidating(false);
                return;
            }

            try {
                // Try to fetch workflows to validate agent access
                await get(`/agent/${agentId}/workflows`);
                setIsValid(true);
            } catch (error) {
                console.error('Error validating agent access:', error);
                setIsValid(false);
            } finally {
                setIsValidating(false);
            }
        };

        if (agentId && username) {
            validateAccess();
        } else {
            setIsValidating(false);
        }
    }, [agentId, username, get]);

    // Common header for public routes
    const CommonHeader = () => (
        <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container mx-auto px-4 py-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-gradient-primary rounded-full flex items-center justify-center">
                            <Workflow className="w-4 h-4 text-primary-foreground" />
                        </div>
                        <div>
                            <h1 className="text-xl font-semibold">AI Assistant</h1>
                        </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                        Welcome, {username}
                    </div>
                </div>
            </div>
        </div>
    );

    // Show loading while validating
    if (isValidating) {
        return (
            <div className="min-h-screen bg-background">
                <CommonHeader />
                <div className="min-h-screen flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            </div>
        );
    }

    // Redirect to home if username is missing or API fails
    if (!username || !isValid) {
        return <Navigate to="/" replace />;
    }

    // Show the shared workflow manager with header
    return (
        <div className="min-h-screen bg-background">
            <CommonHeader />
            <div className="container mx-auto px-4 py-6">
                <SharedWorkflowManager agentId={agentId!} username={username} />
            </div>
        </div>
    );
};

export default SharedWorkflowsPage;
