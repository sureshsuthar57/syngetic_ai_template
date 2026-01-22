import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ArrowLeft, MessageSquare, Plus, Send, Settings, Workflow, Users, FolderOpen, Trash2 } from "lucide-react";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuth } from '../hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import ChatInterface from "./ChatInterface";
import WorkflowManager from "./WorkflowManager";
import UserManager from "./UserManager";
import { useDashboardService, Agent } from "@/services/dashboardService";

interface AgentDetailProps {
  agentId: string;
  onBack: () => void;
}

// Using Agent interface from dashboardService

const agentFormSchema = z.object({
  name: z.string().min(1, "Agent name is required"),
  description: z.string().min(1, "Agent description is required"),
});

// Mock data for agent details
const mockAgent = {
  id: "1",
  name: "Customer Support Agent",
  description: "Handles customer inquiries and support tickets",
  status: "active",
  avatar: "/placeholder.svg"
};

const mockFiles = [
  { id: "1", name: "Training_Data.pdf", size: "2.4 MB", uploadDate: "2024-01-15" },
  { id: "2", name: "FAQ_Database.json", size: "856 KB", uploadDate: "2024-01-10" },
  { id: "3", name: "Product_Specs.docx", size: "1.2 MB", uploadDate: "2024-01-08" }
];

const AgentDetail = ({ agentId, onBack }: AgentDetailProps) => {
  const [activeTab, setActiveTab] = useState("chat");
  const [isEditAgentDialogOpen, setIsEditAgentDialogOpen] = useState(false);
  const [isEditingAgent, setIsEditingAgent] = useState(false);
  const [isLoadingAgent, setIsLoadingAgent] = useState(true);
  const [agentData, setAgentData] = useState<Agent | null>(null);
  const { user, token, isAuthenticated } = useAuth();
  const dashboardService = useDashboardService();

  const form = useForm<z.infer<typeof agentFormSchema>>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const fetchAgentData = async () => {
    if (!user || !isAuthenticated) return;

    try {
      setIsLoadingAgent(true);
      const data = await dashboardService.getAgent(agentId);
      setAgentData(data);
    } catch (error) {
      console.error('Error fetching agent data:', error);
      toast({
        title: "Error",
        description: "Failed to fetch agent data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingAgent(false);
    }
  };

  const editAgent = async (values: z.infer<typeof agentFormSchema>) => {
    if (!agentData) return;

    try {
      setIsEditingAgent(true);

      const updateData = {
        name: values.name,
        description: values.description,
      };

      await dashboardService.updateAgent(agentData.agent_id, updateData);

      toast({
        title: "Agent updated successfully",
        description: "Your AI agent has been updated!",
      });
      form.reset();
      setIsEditAgentDialogOpen(false);

      // Refresh agent data
      await fetchAgentData();

    } catch (error) {
      console.error('Error updating agent:', error);
      toast({
        title: "Error updating agent",
        description: "There was an issue updating your agent. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsEditingAgent(false);
    }
  };

  const handleEditAgent = () => {
    console.log('handleEditAgent called', { agentData });
    if (agentData) {
      form.reset({
        name: agentData.name,
        description: agentData.description,
      });
      setIsEditAgentDialogOpen(true);
    } else {
      console.log('No agent data available');
    }
  };

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchAgentData();
    }
  }, [agentId, isAuthenticated, user]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur">
        <div className="flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center space-x-2 md:space-x-4 overflow-hidden">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="w-4 h-4 mr-0 md:mr-2" />
              <span className="hidden md:inline">Back to Dashboard</span>
            </Button>
            <div className="h-6 w-px bg-border hidden md:block" />
            <Avatar className="w-8 h-8 flex-shrink-0">
              <AvatarImage src={agentData?.avatar ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(agentData?.name || 'Agent')}&background=0D8ABC&color=fff`} />
              <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                {isLoadingAgent ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  (agentData?.name || 'Agent').split(' ').map(n => n[0]).join('')
                )}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <h1 className="text-sm md:text-lg font-semibold truncate">
                {isLoadingAgent ? 'Loading...' : agentData?.name || 'Agent'}
              </h1>
              <Badge variant={(agentData?.status || 'active') === 'active' ? 'default' : 'secondary'} className="text-xs">
                {agentData?.status || 'active'}
              </Badge>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="flex-shrink-0"
            onClick={handleEditAgent}
            disabled={isLoadingAgent || !agentData}
          >
            <Settings className="w-4 h-4 mr-0 md:mr-2" />
            <span className="hidden md:inline">Agent Settings</span>
          </Button>
        </div>
      </header>

      <div className="container mx-auto p-4 md:p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 max-w-md mx-auto md:mx-0 lg:w-96">
            <TabsTrigger value="chat" className="flex-col md:flex-row text-xs md:text-sm">
              <MessageSquare className="w-4 h-4 mb-1 md:mb-0 md:mr-2" />
              <span className="hidden md:inline">Chat</span>
            </TabsTrigger>
            <TabsTrigger value="workflows" className="flex-col md:flex-row text-xs md:text-sm">
              <Workflow className="w-4 h-4 mb-1 md:mb-0 md:mr-2" />
              <span className="hidden md:inline">Workflows</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex-col md:flex-row text-xs md:text-sm">
              <Users className="w-4 h-4 mb-1 md:mb-0 md:mr-2" />
              <span className="hidden md:inline">Users</span>
            </TabsTrigger>
            <TabsTrigger value="files" className="flex-col md:flex-row text-xs md:text-sm">
              <FolderOpen className="w-4 h-4 mb-1 md:mb-0 md:mr-2" />
              <span className="hidden md:inline">Files</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="mt-6">
            <ChatInterface agentId={agentId} />
          </TabsContent>

          <TabsContent value="workflows" className="mt-6">
            <WorkflowManager agentId={agentId} />
          </TabsContent>

          <TabsContent value="users" className="mt-6">
            <UserManager agentId={agentId} />
          </TabsContent>

          <TabsContent value="files" className="mt-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Files</h2>
                <p className="text-muted-foreground">Manage agent training data and resources</p>
              </div>
              <Button className="bg-gradient-primary hover:opacity-90">
                <Plus className="w-4 h-4 mr-2" />
                Upload File
              </Button>
            </div>

            <div className="grid gap-4">
              {mockFiles.map((file) => (
                <Card key={file.id} className="shadow-card">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center">
                          <FolderOpen className="w-5 h-5 text-secondary-foreground" />
                        </div>
                        <div>
                          <h3 className="font-medium">{file.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {file.size} • Uploaded {file.uploadDate}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button variant="outline" size="sm">
                          Download
                        </Button>
                        <Button variant="outline" size="sm">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit Agent Dialog */}
      <Dialog open={isEditAgentDialogOpen} onOpenChange={setIsEditAgentDialogOpen}>
        <DialogContent className="w-2xl max-w-3xl">
          <DialogHeader>
            <DialogTitle>Agent Settings</DialogTitle>
            <DialogDescription>
              Update your AI agent's information
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(editAgent)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Agent Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter agent name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe what this agent does"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    form.reset();
                    setIsEditAgentDialogOpen(false);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isEditingAgent}>
                  {isEditingAgent ? "Updating..." : "Update Agent"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AgentDetail;