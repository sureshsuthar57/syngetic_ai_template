import { useParams } from "react-router-dom";
import { ReactFlowProvider } from "@xyflow/react";
import { useState, useEffect } from "react";
import WorkflowEditor from "../components/WorkflowEditor";
import { useWorkflowAPI } from "../services/workflowService";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";

const AgentWorkflowPage = () => {
  const { agentId, workflowId } = useParams<{
    agentId: string;
    workflowId: string;
  }>();
  const [workflowName, setWorkflowName] = useState<string>("");
  const [workflowDescription, setWorkflowDescription] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const workflowAPI = useWorkflowAPI();
  const { theme } = useTheme();

  useEffect(() => {
    const fetchWorkflowDetails = async () => {
      if (!agentId || !workflowId) return;

      try {
        setIsLoading(true);
        // Fetch agent workflows to get the workflow details
        const agentWorkflows = await workflowAPI.getAgentWorkflows(agentId);
        const targetWorkflow = agentWorkflows.find(
          (w) => w.workflow_id === workflowId
        );

        if (targetWorkflow) {
          setWorkflowName(targetWorkflow.name);
          setWorkflowDescription(targetWorkflow.description || "");
        } else {
          // Fallback to workflow ID if not found
          setWorkflowName(`Workflow ${workflowId}`);
        }
      } catch (error) {
        console.error("Error fetching workflow details:", error);
        // Fallback to workflow ID on error
        setWorkflowName(`Workflow ${workflowId}`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchWorkflowDetails();
  }, [agentId, workflowId, workflowAPI]);

  if (!agentId || !workflowId) {
    return <div className="animate-fade-in">Workflow not found</div>;
  }

  const handleBack = () => {
    window.history.back();
  };

  // Show loading state while fetching workflow details
  if (isLoading) {
    const isLight = theme === "light";
    return (
      <div
        className={cn(
          "min-h-screen flex items-center justify-center",
          isLight ? "bg-white/90" : "bg-slate-900"
        )}
      >
        <div className={isLight ? "text-slate-600" : "text-slate-300"}>
          Loading workflow...
        </div>
      </div>
    );
  }

  return (
    <ReactFlowProvider>
      <WorkflowEditor
        workflowId={workflowId}
        workflowName={workflowName}
        workflowDescription={workflowDescription}
        agentId={agentId}
        onBack={handleBack}
      />
    </ReactFlowProvider>
  );
};

export default AgentWorkflowPage;
