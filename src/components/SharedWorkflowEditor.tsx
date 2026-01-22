import { usePublicWorkflowAPI } from '@/services/publicWorkflowService';
import WorkflowEditor from './WorkflowEditor';

interface SharedWorkflowEditorProps {
    workflowId: string;
    workflowName: string;
    workflowDescription: string;
    agentId: string;
    username: string;
    onBack: () => void;
}

const SharedWorkflowEditor = ({
    workflowId,
    workflowName,
    workflowDescription,
    agentId,
    username,
    onBack
}: SharedWorkflowEditorProps) => {
    const workflowAPI = usePublicWorkflowAPI(username);

    return (
        <WorkflowEditor
            workflowId={workflowId}
            workflowName={workflowName}
            workflowDescription={workflowDescription}
            agentId={agentId}
            onBack={onBack}
            workflowAPI={workflowAPI}
        />
    );
};

export default SharedWorkflowEditor;


