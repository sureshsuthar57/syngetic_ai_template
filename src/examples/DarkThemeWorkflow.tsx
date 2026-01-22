import React from 'react';
import { useNavigate } from 'react-router-dom';
import WorkflowEditor from '@/components/WorkflowEditor';

const DarkThemeWorkflow: React.FC = () => {
    const navigate = useNavigate();

    const handleBack = () => {
        navigate('/workflows');
    };

    return (
        <WorkflowEditor
            workflowId="dark-theme-demo"
            workflowName="Dark Theme Workflow Editor"
            onBack={handleBack}
        />
    );
};

export default DarkThemeWorkflow;

