import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AgentHeader from "./AgentHeader";
import AgentNavigation from "./AgentNavigation";
import ConnectionUI from "./ConnectionUI";

interface Agent {
  agent_id: string;
  name: string;
  description: string;
  status?: string;
  avatar?: string;
}

interface AgentLayoutProps {
  children: React.ReactNode;
  showNavigation?: boolean;
  isContainer?: boolean;
}

const AgentLayout = ({
  children,
  showNavigation = true,
  isContainer = true,
}: AgentLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectingAgent, setConnectingAgent] = useState<Agent | null>(null);

  const handleAgentSwitch = (agent: Agent) => {
    setConnectingAgent(agent);
    setIsConnecting(true);
  };

  const handleConnectionComplete = () => {
    setIsConnecting(false);
    if (connectingAgent) {
      const pathParts = location.pathname.split("/");
      if (pathParts.length === 3 && pathParts[1] === "agent") {
        navigate(`/agent/${connectingAgent.agent_id}`);
      } else if (pathParts.length >= 4) {
        const subRoute = pathParts.slice(3).join("/");
        navigate(`/agent/${connectingAgent.agent_id}/${subRoute}`);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background animate-fade-in">
      <AgentHeader onAgentSwitch={handleAgentSwitch} />
      {showNavigation && <AgentNavigation />}

      {isContainer ? (
        <div className="container mx-auto px-4 md:px-6 pb-6 animate-fade-in">
          {children}
        </div>
      ) : (
        <div className="animate-fade-in px-4 md:px-6 pb-6">{children}</div>
      )}

      <ConnectionUI
        isVisible={isConnecting}
        isDisconnecting={true}
        agentName={connectingAgent?.name}
        onComplete={handleConnectionComplete}
      />
    </div>
  );
};

export default AgentLayout;
