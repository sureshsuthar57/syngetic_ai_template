import React from 'react';
import { useNavigate } from 'react-router-dom';
import WorkflowEditor from '@/components/WorkflowEditor';

const ExampleWorkflow: React.FC = () => {
    const navigate = useNavigate();

    const handleBack = () => {
        navigate('/workflows');
    };

    return (
        <WorkflowEditor
            workflowId="example-workflow-1"
            workflowName="Example API Workflow"
            onBack={handleBack}
        />
    );
};

export default ExampleWorkflow;

