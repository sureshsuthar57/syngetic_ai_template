import { useParams } from 'react-router-dom';
import ChatInterface from '../components/ChatInterface';

const AgentChatPage = () => {
  const { agentId } = useParams<{ agentId: string }>();

  if (!agentId) {
    return <div className="animate-fade-in">Agent not found</div>;
  }

  return <ChatInterface agentId={agentId} />;
};

export default AgentChatPage;