import React from 'react';
import { useNavigate } from 'react-router-dom';
import WorkflowEditor from '@/components/WorkflowEditor';

const MenuSelectionWorkflow: React.FC = () => {
    const navigate = useNavigate();

    const handleBack = () => {
        navigate('/workflows');
    };

    return (
        <WorkflowEditor
            workflowId="menu-selection-workflow"
            workflowName="Selection Based Menu Retrieval"
            onBack={handleBack}
        />
    );
};

export default MenuSelectionWorkflow;

