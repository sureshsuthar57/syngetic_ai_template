import { WorkflowLog, WorkflowEventDetail } from '@/types/workflow';

// Workflow Logs Methods
export const fetchWorkflowLogs = async (conversationId: string, messageId: string): Promise<WorkflowLog[] | null> => {
    try {
        const response = await fetch(
            `https://cynthetixapi-fha0fdd0eacee4cp.westus-01.azurewebsites.net//conversation/${conversationId}/message/${messageId}/logs`
        );

        if (!response.ok) {
            if (response.status === 404) {
                return null; // No workflow used
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching workflow logs:', error);
        throw error;
    }
};

export const fetchWorkflowEventDetail = async (workflowId: string, logId: string, eventId: string): Promise<WorkflowEventDetail> => {
    try {
        const response = await fetch(
            `https://cynthetixapi-fha0fdd0eacee4cp.westus-01.azurewebsites.net//workflow/${workflowId}/log/${logId}/event/${eventId}`
        );

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error fetching workflow event detail:', error);
        throw error;
    }
};
