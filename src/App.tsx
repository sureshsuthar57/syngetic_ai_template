import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { GlobalClipboardProvider } from "@/contexts/GlobalClipboardContext";
import LoginPage from "./components/LoginPage";
import Dashboard from "./components/Dashboard";
import AgentChatPage from "./pages/AgentChatPage";
import AgentConversationPage from "./pages/AgentConversationPage";
import AgentWorkflowsPage from "./pages/AgentWorkflowsPage";
import AgentWorkflowPage from "./pages/AgentWorkflowPage";
import AgentUsersPage from "./pages/AgentUsersPage";
import AgentFilesPage from "./pages/AgentFilesPage";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import PublicAgentPage from "./pages/PublicAgentPage";
import SharedWorkflowsPage from "./pages/SharedWorkflowsPage";
import SharedWorkflowPage from "./pages/SharedWorkflowPage";
import HtmlRenderingTest from "./components/HtmlRenderingTest";
import NotFound from "./pages/NotFound";
import PrivateRoute from "./components/PrivateRoute";
import AgentLayout from "./components/AgentLayout";
// import SignupPage from "./pages/SignupPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <GlobalClipboardProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route
              path="/dashboard"
              element={
                <PrivateRoute>
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/agent/:agentId"
              element={
                <PrivateRoute>
                  <AgentLayout>
                    <AgentChatPage />
                  </AgentLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/agent/:agentId/conversation/:chatId"
              element={
                <PrivateRoute>
                  <AgentLayout>
                    <AgentConversationPage />
                  </AgentLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/agent/:agentId/workflows"
              element={
                <PrivateRoute>
                  <AgentLayout>
                    <AgentWorkflowsPage />
                  </AgentLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/agent/:agentId/workflow/:workflowId"
              element={
                <PrivateRoute>
                  <AgentLayout showNavigation={false}>
                    <AgentWorkflowPage />
                  </AgentLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/agent/:agentId/users"
              element={
                <PrivateRoute>
                  <AgentLayout>
                    <AgentUsersPage />
                  </AgentLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/agent/:agentId/files"
              element={
                <PrivateRoute>
                  <AgentLayout>
                    <AgentFilesPage />
                  </AgentLayout>
                </PrivateRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <PrivateRoute>
                  <Profile />
                </PrivateRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <PrivateRoute>
                  <Settings />
                </PrivateRoute>
              }
            />
            <Route
              path="/test/html-rendering"
              element={
                <PrivateRoute>
                  <HtmlRenderingTest />
                </PrivateRoute>
              }
            />
            {/* Public routes - unified component */}
            <Route
              path="/agent/:agentId/external/:username"
              element={<PublicAgentPage />}
            />
            <Route
              path="/agent/:agentId/shared/:username"
              element={<PublicAgentPage />}
            />
            <Route
              path="/agent/:agentId/workflows/shared/:username"
              element={<SharedWorkflowsPage />}
            />
            <Route
              path="/agent/:agentId/workflow/:workflowId/shared/:username"
              element={<SharedWorkflowPage />}
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </GlobalClipboardProvider>
  </QueryClientProvider>
);

export default App;
