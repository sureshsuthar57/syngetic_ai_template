import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronDown, Settings, ArrowLeft, Sun, Moon } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "../hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import ConnectionUI from "./ConnectionUI";
import { useDashboardService, Agent } from "@/services/dashboardService";
import {
  getCynthetixLogoByTheme,
  shouldShowFinalytixLogo,
  getFinalytixLogoByTheme,
} from "../utils/logoUtils";
import { useTheme } from "../contexts/ThemeContext";
import { Switch } from "./ui/switch";

// Using Agent interface from dashboardService

interface AgentHeaderProps {
  onAgentSwitch?: (agent: Agent) => void;
}

const agentFormSchema = z.object({
  name: z.string().min(1, "Agent name is required"),
  description: z.string().min(1, "Agent description is required"),
});

const AgentHeader = ({ onAgentSwitch }: AgentHeaderProps) => {
  const { agentId } = useParams();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const location = useLocation();
  const { user, token } = useAuth();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [currentAgent, setCurrentAgent] = useState<Agent | null>(null);
  const [isEditAgentDialogOpen, setIsEditAgentDialogOpen] = useState(false);
  const [isEditingAgent, setIsEditingAgent] = useState(false);
  const dashboardService = useDashboardService();

  const form = useForm<z.infer<typeof agentFormSchema>>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const data = await dashboardService.getAgents();
        setAgents(data);
        const current = data.find((agent: Agent) => agent.agent_id === agentId);
        setCurrentAgent(current || null);
      } catch (error) {
        console.error("Error fetching agents:", error);
      }
    };

    if (user && agentId) {
      fetchAgents();
    }
  }, [user, agentId, token, dashboardService]);

  const handleAgentSwitch = (newAgentId: string) => {
    const targetAgent = agents.find((agent) => agent.agent_id === newAgentId);
    if (targetAgent && onAgentSwitch) {
      onAgentSwitch(targetAgent);
      navigate(`/agent/${newAgentId}`);
    }
  };

  const editAgent = async (values: z.infer<typeof agentFormSchema>) => {
    if (!currentAgent) return;

    try {
      setIsEditingAgent(true);

      const updateData = {
        name: values.name,
        description: values.description,
      };

      await dashboardService.updateAgent(currentAgent.agent_id, updateData);

      toast({
        title: "Agent updated successfully",
        description: "Your AI agent has been updated!",
      });
      form.reset();
      setIsEditAgentDialogOpen(false);

      // Refresh agents list to get updated data
      const data = await dashboardService.getAgents();
      setAgents(data);
      const current = data.find((agent: Agent) => agent.agent_id === agentId);
      setCurrentAgent(current || null);
    } catch (error) {
      console.error("Error updating agent:", error);
      toast({
        title: "Error updating agent",
        description:
          "There was an issue updating your agent. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsEditingAgent(false);
    }
  };

  const handleEditAgent = () => {
    if (currentAgent) {
      form.reset({
        name: currentAgent.name,
        description: currentAgent.description,
      });
      setIsEditAgentDialogOpen(true);
    }
  };

  return (
    <header className="border-b border-border bg-card/50 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4 md:px-6">
        <div className="flex items-center space-x-3 md:space-x-4">
          {shouldShowFinalytixLogo() ? (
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
          <div className="h-6 w-px bg-border hidden md:block" />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft className="w-4 h-4 mr-0 md:mr-2" />
            <span className="hidden md:inline">Back to Dashboard</span>
          </Button>
          <div className="h-6 w-px bg-border hidden md:block" />

          {currentAgent && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center space-x-3 p-3 rounded-xl hover:bg-accent/50 hover-scale transition-all duration-300 border border-transparent hover:border-border/20 hover:shadow-sm"
                >
                  <div className="relative">
                    <Avatar className="w-10 h-10 flex-shrink-0 ring-2 ring-primary/20 transition-all duration-300 hover:ring-primary/40">
                      <AvatarImage
                        src={
                          currentAgent.avatar ||
                          `https://ui-avatars.com/api/?name=${encodeURIComponent(
                            currentAgent.name
                          )}&background=0D8ABC&color=fff`
                        }
                      />
                      <AvatarFallback className="bg-gradient-primary text-primary-foreground font-semibold">
                        {currentAgent.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-0.5 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
                      <div className="w-2 h-2 bg-primary-foreground rounded-full animate-pulse" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-2">
                      <h1 className="text-sm md:text-lg font-semibold truncate group-hover:text-primary transition-colors">
                        {currentAgent.name}
                      </h1>
                      <Badge
                        variant={
                          currentAgent.status === "active"
                            ? "default"
                            : "secondary"
                        }
                        className="text-xs animate-fade-in"
                      >
                        {currentAgent.status || "active"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      Click to switch agents
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-80 p-2 animate-scale-in border-border/50 shadow-lg backdrop-blur-sm bg-card/95"
                sideOffset={8}
              >
                <div className="mb-2 px-2 py-1">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Switch Agent ({agents.length})
                  </p>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-1 scrollbar-modern">
                  {agents.map((agent) => (
                    <DropdownMenuItem
                      key={agent.agent_id}
                      onClick={() => handleAgentSwitch(agent.agent_id)}
                      className={`p-3 rounded-lg cursor-pointer transition-all duration-200 hover-scale ${
                        agent.agent_id === agentId
                          ? "bg-primary/10 border border-primary/20 shadow-sm"
                          : "hover:bg-accent/50 border border-transparent hover:border-border/20"
                      }`}
                    >
                      <div className="flex items-center space-x-3 w-full">
                        <div className="relative">
                          <Avatar className="w-10 h-10 transition-all duration-200">
                            <AvatarImage
                              src={
                                agent.avatar ||
                                `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                  agent.name
                                )}&background=0D8ABC&color=fff`
                              }
                            />
                            <AvatarFallback className="bg-gradient-primary text-primary-foreground text-sm font-semibold">
                              {agent.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          {agent.agent_id === agentId && (
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-primary rounded-full flex items-center justify-center animate-scale-in">
                              <div className="w-2 h-2 bg-primary-foreground rounded-full" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium truncate text-sm">
                              {agent.name}
                            </p>
                            {agent.agent_id === agentId && (
                              <Badge
                                variant="secondary"
                                className="text-xs animate-fade-in"
                              >
                                Current
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate leading-relaxed">
                            {agent.description}
                          </p>
                        </div>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex items-center space-x-2 md:space-x-4">
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4" />
            <Switch
              checked={theme === "dark"}
              onCheckedChange={(checked) =>
                setTheme(checked ? "dark" : "light")
              }
            />
            <Moon className="h-4 w-4" />
          </div>
          <Button
            variant="outline"
            size="sm"
            className="flex-shrink-0"
            onClick={handleEditAgent}
            disabled={!currentAgent}
          >
            <Settings className="w-4 h-4 mr-0 md:mr-2" />
            <span className="hidden md:inline">Agent Settings</span>
          </Button>
        </div>
      </div>

      {/* Edit Agent Dialog */}
      <Dialog
        open={isEditAgentDialogOpen}
        onOpenChange={setIsEditAgentDialogOpen}
      >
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
                        className={"scrollbar-modern"}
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
    </header>
  );
};

export default AgentHeader;
