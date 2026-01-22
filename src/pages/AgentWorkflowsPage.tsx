import { useParams } from 'react-router-dom';
import WorkflowManager from '../components/WorkflowManager';

const AgentWorkflowsPage = () => {
  const { agentId } = useParams<{ agentId: string }>();

  if (!agentId) {
    return <div className="animate-fade-in">Agent not found</div>;
  }

  return <WorkflowManager agentId={agentId} />;
};

export default AgentWorkflowsPage;