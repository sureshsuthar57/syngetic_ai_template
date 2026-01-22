import {
  useParams,
  Navigate,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import { useEffect, useState } from "react";
import { useExternalApiService } from "../services/useExternalApiService";
import ExternalChatInterface from "../components/ExternalChatInterface";
import SharedWorkflowManager from "../components/SharedWorkflowManager";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, Workflow } from "lucide-react";
import {
  getCynthetixLogoByTheme,
  shouldShowFinalytixLogo,
  getFinalytixLogoByTheme,
} from "../utils/logoUtils";
import { useTheme } from "../contexts/ThemeContext";
import FinalytixDataDisplay from "../components/FinalytixDataDisplay";

const PublicAgentPage = () => {
  const { agentId, username } = useParams<{
    agentId: string;
    username: string;
  }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [isValidating, setIsValidating] = useState(true);
  const [isValid, setIsValid] = useState(false);
  const [activeTab, setActiveTab] = useState("chat");
  const { get } = useExternalApiService(username);
  const { theme } = useTheme();

  console.log(theme, "Verify Theme Logo Over Here");

  // Check if access=finalytics is passed
  const isFinalyticsAccess = searchParams.get("access") === "finalytics";

  console.log(isFinalyticsAccess, "Verify theme mode");

  // Determine if this is an external route (no tabs) or shared route (with tabs)
  const isExternalRoute = location.pathname.includes("/external/");
  // const isSharedRoute = location.pathname.includes('/shared/');

  // Set active tab based on query parameter
  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab === "workflows") {
      setActiveTab("workflows");
    }
  }, [searchParams]);

  useEffect(() => {
    const validateAccess = async () => {
      // Check if the username is present
      if (!username) {
        setIsValidating(false);
        return;
      }

      try {
        // Try to fetch conversations to validate agent access
        await get(`/conversations/${agentId}`);
        setIsValid(true);
      } catch (error) {
        console.error("Error validating agent access:", error);
        setIsValid(false);
      } finally {
        setIsValidating(false);
      }
    };

    if (agentId && username) {
      validateAccess();
    } else {
      setIsValidating(false);
    }
  }, [agentId, username, get]);

  // Show loading while validating
  if (isValidating) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Redirect to home if the username is missing or API fails
  if (!username || !isValid) {
    return <Navigate to="/" replace />;
  }

  // Common header for both routes
  const CommonHeader = () => (
    <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {isFinalyticsAccess ? (
              <img
                src={getFinalytixLogoByTheme(theme)}
                alt="Finalytix powered by Cynthetix"
                className="h-14 w-auto"
              />
            ) : (
              <img
                src={getCynthetixLogoByTheme(theme)}
                alt="Syngentix"
                className="h-14 w-auto"
              />
            )}
          </div>
          <div className="flex items-center space-x-4">
            {isFinalyticsAccess && <FinalytixDataDisplay />}
            <div className="text-sm text-muted-foreground">
              Welcome, {username}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // For external route, show only chat interface (no tabs, no workflow access)
  if (isExternalRoute) {
    return <ExternalChatInterface agentId={agentId!} username={username} />;
  }

  // For shared route, show tabs interface with chat and workflows
  return (
    <div className="min-h-screen bg-background">
      <CommonHeader />
      <div className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="chat" className="flex items-center space-x-2">
              <MessageSquare className="w-4 h-4" />
              <span>Chat</span>
            </TabsTrigger>
            <TabsTrigger
              value="workflows"
              className="flex items-center space-x-2"
            >
              <Workflow className="w-4 h-4" />
              <span>Workflows</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="mt-0">
            <ExternalChatInterface
              agentId={agentId!}
              username={username}
              hideHeader={true}
            />
          </TabsContent>

          <TabsContent value="workflows" className="mt-0">
            <SharedWorkflowManager agentId={agentId!} username={username} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default PublicAgentPage;
