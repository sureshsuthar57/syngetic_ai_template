import { useParams } from 'react-router-dom';
import FileManager from '../components/FileManager';

const AgentFilesPage = () => {
  const { agentId } = useParams<{ agentId: string }>();

  if (!agentId) {
    return <div className="animate-fade-in">Agent not found</div>;
  }

  return <FileManager agentId={agentId} />;
};

export default AgentFilesPage;