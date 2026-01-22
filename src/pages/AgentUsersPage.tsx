import { useParams } from 'react-router-dom';
import UserManager from '../components/UserManager';

const AgentUsersPage = () => {
  const { agentId } = useParams<{ agentId: string }>();

  if (!agentId) {
    return <div className="animate-fade-in">Agent not found</div>;
  }

  return <UserManager agentId={agentId} />;
};

export default AgentUsersPage;