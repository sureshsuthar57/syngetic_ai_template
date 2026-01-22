import React from 'react';
import { useNavigate } from 'react-router-dom';
import WorkflowEditor from '@/components/WorkflowEditor';
import { ThemeProvider } from '@/contexts/ThemeContext';

const TurboFlowDemo: React.FC = () => {
    const navigate = useNavigate();

    const handleBack = () => {
        navigate('/workflows');
    };

    return (
        <ThemeProvider>
            <WorkflowEditor
                workflowId="turbo-flow-demo"
                workflowName="Turbo Flow Workflow Editor"
                onBack={handleBack}
            />
        </ThemeProvider>
    );
};

export default TurboFlowDemo;
























