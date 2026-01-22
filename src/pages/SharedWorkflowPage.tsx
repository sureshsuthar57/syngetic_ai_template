import { useParams, Navigate, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { useExternalApiService } from '../services/useExternalApiService';
import SharedWorkflowEditor from '../components/SharedWorkflowEditor';
import { ApiWorkflow } from '../services/workflowService';
import { Workflow } from 'lucide-react';

const SharedWorkflowPage = () => {
    const navigate = useNavigate();
    const { agentId, workflowId, username } = useParams<{ agentId: string; workflowId: string; username: string }>();
    const [workflowName, setWorkflowName] = useState<string>('');
    const [workflowDescription, setWorkflowDescription] = useState<string>('');
    const [isLoading, setIsLoading] = useState(true);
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

    useEffect(() => {
        const fetchWorkflowDetails = async () => {
            if (!agentId || !workflowId || !isValid) return;

            try {
                setIsLoading(true);
                // Fetch agent workflows to get the workflow details
                const response = await get<ApiWorkflow[]>(`/agent/${agentId}/workflows`);
                const agentWorkflows = response.data;
                const targetWorkflow = agentWorkflows.find(w => w.workflow_id === workflowId);

                if (targetWorkflow) {
                    setWorkflowName(targetWorkflow.name);
                    setWorkflowDescription(targetWorkflow.description || '');
                } else {
                    // Fallback to workflow ID if not found
                    setWorkflowName(`Workflow ${workflowId}`);
                }
            } catch (error) {
                console.error('Error fetching workflow details:', error);
                // Fallback to workflow ID on error
                setWorkflowName(`Workflow ${workflowId}`);
            } finally {
                setIsLoading(false);
            }
        };

        if (isValid) {
            fetchWorkflowDetails();
        }
    }, [agentId, workflowId, isValid, get]);

    // Show loading while validating
    if (isValidating) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    // Redirect to home if username is missing or API fails
    if (!username || !isValid) {
        return <Navigate to="/" replace />;
    }

    if (!agentId || !workflowId) {
        return <div className="animate-fade-in">Workflow not found</div>;
    }

    const handleBack = () => {
        // Navigate back to the shared workflow list (workflows tab)
        navigate(`/agent/${agentId}/shared/${username}?tab=workflows`);
    };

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

    // Show loading state while fetching workflow details
    if (isLoading) {
        return (
            <div className="min-h-screen bg-background">
                <CommonHeader />
                <div className="min-h-screen flex items-center justify-center">
                    <div className="text-muted-foreground">Loading workflow...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background">
            <CommonHeader />
            <div className="container mx-auto px-4 py-6">
                <ReactFlowProvider>
                    <SharedWorkflowEditor
                        workflowId={workflowId}
                        workflowName={workflowName}
                        workflowDescription={workflowDescription}
                        agentId={agentId}
                        username={username}
                        onBack={handleBack}
                    />
                </ReactFlowProvider>
            </div>
        </div>
    );
};

export default SharedWorkflowPage;
