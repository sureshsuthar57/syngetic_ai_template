import React from 'react';
import { useNavigate } from 'react-router-dom';
import WorkflowEditor from '@/components/WorkflowEditor';

const DemoWorkflow: React.FC = () => {
    const navigate = useNavigate();

    const handleBack = () => {
        navigate('/workflows');
    };

    return (
        <WorkflowEditor
            workflowId="demo-menu-workflow"
            workflowName="Selection Based Menu Retrieval"
            onBack={handleBack}
        />
    );
};

export default DemoWorkflow;

