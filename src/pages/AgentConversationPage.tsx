import { useParams } from 'react-router-dom';
import ChatInterface from '../components/ChatInterface';

const AgentConversationPage = () => {
  const { agentId, chatId } = useParams<{ agentId: string; chatId: string }>();

  if (!agentId || !chatId) {
    return <div className="animate-fade-in">Conversation not found</div>;
  }

  return <ChatInterface agentId={agentId} conversationId={chatId} />;
};

export default AgentConversationPage;