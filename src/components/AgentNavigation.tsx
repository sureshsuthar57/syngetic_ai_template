import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, Workflow, Users, FolderOpen } from "lucide-react";

const AgentNavigation = () => {
  const { agentId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  // Determine active tab based on current route
  const getActiveTab = () => {
    const path = location.pathname;
    if (path === `/agent/${agentId}`) return 'chat';
    if (path.includes('/workflows')) return 'workflows';
    if (path.includes('/users')) return 'users';
    if (path.includes('/files')) return 'files';
    return 'chat';
  };

  const handleTabChange = (value: string) => {
    switch (value) {
      case 'chat':
        navigate(`/agent/${agentId}`);
        break;
      case 'workflows':
        navigate(`/agent/${agentId}/workflows`);
        break;
      case 'users':
        navigate(`/agent/${agentId}/users`);
        break;
      case 'files':
        navigate(`/agent/${agentId}/files`);
        break;
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-6 animate-fade-in">
      <Tabs value={getActiveTab()} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-4 max-w-md mx-auto md:mx-0 lg:w-96 bg-card/50 backdrop-blur border border-border/20">
          <TabsTrigger 
            value="chat" 
            className="flex-col md:flex-row text-xs md:text-sm transition-all duration-300 hover-scale data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
          >
            <MessageSquare className="w-4 h-4 mb-1 md:mb-0 md:mr-2 transition-transform duration-200" />
            <span className="hidden md:inline">Chat</span>
          </TabsTrigger>
          <TabsTrigger 
            value="workflows" 
            className="flex-col md:flex-row text-xs md:text-sm transition-all duration-300 hover-scale data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
          >
            <Workflow className="w-4 h-4 mb-1 md:mb-0 md:mr-2 transition-transform duration-200" />
            <span className="hidden md:inline">Workflows</span>
          </TabsTrigger>
          <TabsTrigger 
            value="users" 
            className="flex-col md:flex-row text-xs md:text-sm transition-all duration-300 hover-scale data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
          >
            <Users className="w-4 h-4 mb-1 md:mb-0 md:mr-2 transition-transform duration-200" />
            <span className="hidden md:inline">Users</span>
          </TabsTrigger>
          <TabsTrigger 
            value="files" 
            className="flex-col md:flex-row text-xs md:text-sm transition-all duration-300 hover-scale data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
          >
            <FolderOpen className="w-4 h-4 mb-1 md:mb-0 md:mr-2 transition-transform duration-200" />
            <span className="hidden md:inline">Files</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
};

export default AgentNavigation;