import React from 'react';
import { useNavigate } from 'react-router-dom';
import WorkflowEditor from '@/components/WorkflowEditor';
import { ThemeProvider } from '@/contexts/ThemeContext';

const SimpleTurboFlowDemo: React.FC = () => {
    const navigate = useNavigate();

    const handleBack = () => {
        navigate('/workflows');
    };

    return (
        <ThemeProvider>
            <WorkflowEditor
                workflowId="simple-turbo-flow-demo"
                workflowName="Simple Turbo Flow Workflow Editor"
                onBack={handleBack}
            />
        </ThemeProvider>
    );
};

export default SimpleTurboFlowDemo;
























