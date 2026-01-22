import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
    AlertTriangle,
    Bot,
    Edit,
    FolderOpen,
    Grid3X3,
    List,
    LogOut,
    MessageSquare,
    Moon,
    Plus,
    Settings,
    Sparkles,
    Sun,
    Trash2,
    Users,
    Wifi,
    Workflow,
    Zap
} from "lucide-react";
import { useAuth } from '../hooks/useAuth';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '@/store';
import { azureLogin, logout } from '../store/slices/authSlice';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/hooks/use-toast';
import { getCynthetixLogoByTheme, shouldShowFinalytixLogo, getFinalytixLogoByTheme } from '../utils/logoUtils';
import { useTheme } from '../contexts/ThemeContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Agent, CreateAgentRequest, useDashboardService } from '@/services/dashboardService';
import ConnectionUI from './ConnectionUI';
import ExpandableSearch from './ExpandableSearch';

// Mock data for stats calculation
const mockAgents = [
    {
        id: "1",
        name: "Customer Support Agent",
        description: "Handles customer inquiries and support tickets",
        status: "active",
        conversations: 12,
        workflows: 3,
        users: 5,
        files: 8,
        avatar: "/placeholder.svg"
    },
    {
        id: "2",
        name: "Sales Assistant",
        description: "Helps with lead qualification and sales processes",
        status: "active",
        conversations: 8,
        workflows: 2,
        users: 3,
        files: 15,
        avatar: "/placeholder.svg"
    },
    {
        id: "3",
        name: "HR Onboarding Bot",
        description: "Assists new employees with onboarding process",
        status: "inactive",
        conversations: 4,
        workflows: 1,
        users: 2,
        files: 6,
        avatar: "/placeholder.svg"
    }
];

// Using Agent interface from dashboardService

const agentFormSchema = z.object({
    name: z.string().min(1, "Agent name is required"),
    description: z.string().min(1, "Agent description is required"),
});

const Dashboard = () => {
    const [userAgents, setUserAgents] = useState<Agent[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateAgentDialogOpen, setIsCreateAgentDialogOpen] = useState(false);
    const [isEditAgentDialogOpen, setIsEditAgentDialogOpen] = useState(false);
    const [isDeleteAgentDialogOpen, setIsDeleteAgentDialogOpen] = useState(false);
    const [isCreatingAgent, setIsCreatingAgent] = useState(false);
    const [isEditingAgent, setIsEditingAgent] = useState(false);
    const [isDeletingAgent, setIsDeletingAgent] = useState(false);
    const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
    const [isConnecting, setIsConnecting] = useState(false);
    const [connectingAgent, setConnectingAgent] = useState<Agent | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const { user, token, isAuthenticated, isLoading: authLoading } = useAuth();
    const dispatch = useDispatch<AppDispatch>();
    const navigate = useNavigate();
    const { theme, setTheme } = useTheme();
    const dashboardService = useDashboardService();

    const form = useForm<z.infer<typeof agentFormSchema>>({
        resolver: zodResolver(agentFormSchema),
        defaultValues: {
            name: "",
            description: "",
        },
    });

    const fetchAgents = async () => {
        if (!user || !isAuthenticated) return;

        try {
            setIsLoading(true);
            const data = await dashboardService.getAgents();
            setUserAgents(data);
        } catch (error) {
            console.error('Error fetching agents:', error);
            toast({
                title: "Error",
                description: "Failed to fetch agents. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    // Check authentication on component mount
    useEffect(() => {
        const checkAuth = async () => {
            if (!isAuthenticated && !authLoading) {
                try {
                    await dispatch(azureLogin()).unwrap();
                } catch (error) {
                    console.error('Authentication check failed:', error);
                    navigate('/');
                    return;
                }
            }
        };

        checkAuth();
    }, [dispatch, isAuthenticated, authLoading, navigate]);

    // Fetch agents when user is authenticated
    useEffect(() => {
        if (isAuthenticated && user) {
            fetchAgents();
        }
    }, [user, isAuthenticated]);

    const createAgent = async (values: z.infer<typeof agentFormSchema>) => {
        try {
            setIsCreatingAgent(true);

            const agentData: CreateAgentRequest = {
                name: values.name,
                description: values.description,
                instructions: "You are a helpful AI assistant.",
                model: "gpt-3.5-turbo",
                temperature: 0.7,
                max_tokens: 2000,
                top_p: 1,
                frequency_penalty: 0,
                presence_penalty: 0,
                response_format: "text",
                tools: [],
                tool_choice: "auto",
                parallel_tool_calls: true
            };

            await dashboardService.createAgent(agentData);

            toast({
                title: "Agent created successfully",
                description: "Your new agent has been created and is ready to use.",
            });

            // Reset form and close dialog
            form.reset();
            setIsCreateAgentDialogOpen(false);

            // Refresh agents list
            await fetchAgents();

        } catch (error) {
            console.error('Error creating agent:', error);
            toast({
                title: "Error creating agent",
                description: "There was an issue creating your agent. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsCreatingAgent(false);
        }
    };

    const editAgent = async (values: z.infer<typeof agentFormSchema>) => {
        if (!selectedAgent) return;

        try {
            setIsEditingAgent(true);

            const updateData = {
                name: values.name,
                description: values.description,
            };

            await dashboardService.updateAgent(selectedAgent.agent_id, updateData);

            toast({
                title: "Agent updated successfully",
                description: "Your AI agent has been updated!",
            });
            form.reset();
            setIsEditAgentDialogOpen(false);
            setSelectedAgent(null);

            // Refresh agents list
            await fetchAgents();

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

    const deleteAgent = async () => {
        if (!selectedAgent) return;

        try {
            setIsDeletingAgent(true);
            await dashboardService.deleteAgent(selectedAgent.agent_id);

            toast({
                title: "Agent deleted successfully",
                description: "Your AI agent has been removed.",
            });
            setIsDeleteAgentDialogOpen(false);
            setSelectedAgent(null);

            // Refresh agents list
            await fetchAgents();

        } catch (error) {
            console.error('Error deleting agent:', error);
            toast({
                title: "Error deleting agent",
                description: "There was an issue deleting your agent. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsDeletingAgent(false);
        }
    };

    const handleEditAgent = (agent: Agent) => {
        setSelectedAgent(agent);
        form.reset({
            name: agent.name,
            description: agent.description,
        });
        setIsEditAgentDialogOpen(true);
    };

    const handleDeleteAgent = (agent: Agent) => {
        setSelectedAgent(agent);
        setIsDeleteAgentDialogOpen(true);
    };

    const handleConnectToAgent = (agent: Agent) => {
        setConnectingAgent(agent);
        setIsConnecting(true);
    };

    const handleConnectionComplete = () => {
        setIsConnecting(false);
        if (connectingAgent) {
            navigate(`/agent/${connectingAgent.agent_id}`);
        }
    };

    const handleLogout = async () => {
        try {
            await dispatch(logout()).unwrap();
            navigate('/');
            toast({
                title: "Logged out successfully",
                description: "You have been logged out of your account.",
            });
        } catch (error) {
            console.error('Logout error:', error);
        }
    };

    const [activeTab, setActiveTab] = useState("overview");

    // Load view mode from localStorage on component mount
    useEffect(() => {
        const savedViewMode = localStorage.getItem('agentViewMode') as 'grid' | 'list';
        if (savedViewMode) {
            setViewMode(savedViewMode);
        }
    }, []);

    // Save view mode to localStorage when it changes
    const handleViewModeChange = (mode: 'grid' | 'list') => {
        setViewMode(mode);
        localStorage.setItem('agentViewMode', mode);
    };

    // Filter agents based on search query
    const filteredAgents = userAgents?.filter(agent =>
        agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        agent.description.toLowerCase().includes(searchQuery.toLowerCase())
    ) || [];

    // Show loading while authentication or data is loading
    if (authLoading || (!isAuthenticated && !user)) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center">
                    <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center mx-auto mb-4">
                        <Bot className="w-5 h-5 text-primary-foreground animate-pulse" />
                    </div>
                    <p className="text-muted-foreground">Loading...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background">
            {/* Header */}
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
                    </div>
                    <div className="flex items-center space-x-2 md:space-x-4">
                        <div className="flex items-center gap-2">
                            <Sun className="h-4 w-4" />
                            <Switch
                                checked={theme === "dark"}
                                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                            />
                            <Moon className="h-4 w-4" />
                        </div>
                        <Button variant="outline" size="sm" className="hidden md:flex">
                            <Settings className="w-4 h-4 mr-2" />
                            Settings
                        </Button>
                        <Button variant="outline" size="sm" className="md:hidden">
                            <Settings className="w-4 h-4" />
                        </Button>
                        <Avatar className="w-8 h-8">
                            <AvatarImage src={user?.picture} />
                            <AvatarFallback>{user?.name?.charAt(0) || 'U'}</AvatarFallback>
                        </Avatar>
                        <Button variant="ghost" size="sm" onClick={handleLogout}>
                            <LogOut className="w-4 h-4" />
                            <span className="hidden md:inline ml-2">Logout</span>
                        </Button>
                    </div>
                </div>
            </header>

            <div className="container mx-auto p-4 md:p-6 space-y-6 md:space-y-8">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-3 max-w-md mx-auto md:mx-0 lg:w-96">
                        <TabsTrigger value="overview" className="text-sm">Overview</TabsTrigger>
                        <TabsTrigger value="profile" className="text-sm">Profile</TabsTrigger>
                        <TabsTrigger value="settings" className="text-sm">Settings</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-6">
                        {/* Quick Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                            <Card className="shadow-card">
                                <CardContent className="p-6">
                                    <div className="flex items-center space-x-2">
                                        <Bot className="w-5 h-5 text-primary" />
                                        <h3 className="font-medium">Total Agents</h3>
                                    </div>
                                    <p className="text-2xl font-bold mt-2">
                                        {isLoading ? '...' : userAgents?.length || 0}
                                    </p>
                                </CardContent>
                            </Card>
                            <Card className="shadow-card">
                                <CardContent className="p-6">
                                    <div className="flex items-center space-x-2">
                                        <MessageSquare className="w-5 h-5 text-primary" />
                                        <h3 className="font-medium">Active Chats</h3>
                                    </div>
                                    <p className="text-2xl font-bold mt-2">
                                        {mockAgents.reduce((acc, agent) => acc + agent.conversations, 0)}
                                    </p>
                                </CardContent>
                            </Card>
                            <Card className="shadow-card">
                                <CardContent className="p-6">
                                    <div className="flex items-center space-x-2">
                                        <Workflow className="w-5 h-5 text-primary" />
                                        <h3 className="font-medium">Workflows</h3>
                                    </div>
                                    <p className="text-2xl font-bold mt-2">
                                        {isLoading ? '...' : userAgents?.reduce((acc, agent) => acc + (agent.workflows?.length || 0), 0) || 0}
                                    </p>
                                </CardContent>
                            </Card>
                            <Card className="shadow-card">
                                <CardContent className="p-6">
                                    <div className="flex items-center space-x-2">
                                        <Users className="w-5 h-5 text-primary" />
                                        <h3 className="font-medium">Team Members</h3>
                                    </div>
                                    <p className="text-2xl font-bold mt-2">
                                        {mockAgents.reduce((acc, agent) => acc + agent.users, 0)}
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Agents Section */}
                        <div className="space-y-4">
                            <div className="flex flex-col space-y-5 items-center justify-between w-full">
                                <div className="flex items-center justify-between w-full">
                                    <h2 className="text-xl md:text-2xl font-bold flex-shrink-0">Your Agents</h2>
                                    <div className="flex items-center space-x-2 flex-shrink-0">
                                        {/* Search Component */}
                                        <ExpandableSearch
                                            placeholder="Search agents..."
                                            onSearch={setSearchQuery}
                                            className="flex-shrink-0"
                                        />

                                        {/* View Toggle */}
                                        <div className="flex items-center border border-border rounded-lg p-1 relative overflow-hidden">
                                            {/* Active Background - Smooth sliding animation */}
                                            <div
                                                className={`
                                                    absolute top-1 bottom-1 bg-primary rounded-md transition-all duration-300 ease-in-out
                                                    ${viewMode === 'grid' ? 'left-1 w-8' : 'left-9 w-8'}
                                                `}
                                            />

                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleViewModeChange('grid')}
                                                className={`
                                                    relative z-10 p-2 h-8 w-8 transition-all duration-300 ease-in-out
                                                    ${viewMode === 'grid' ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}
                                                `}
                                            >
                                                <Grid3X3 className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleViewModeChange('list')}
                                                className={`
                                                    relative z-10 p-2 h-8 w-8 transition-all duration-300 ease-in-out
                                                    ${viewMode === 'list' ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}
                                                `}
                                            >
                                                <List className="w-4 h-4" />
                                            </Button>
                                        </div>

                                        {/* Create Agent Button */}
                                        <Dialog open={isCreateAgentDialogOpen} onOpenChange={setIsCreateAgentDialogOpen}>
                                            <DialogTrigger asChild>
                                                <Button className="bg-gradient-primary hover:opacity-90" size="sm">
                                                    <Plus className="w-4 h-4 mr-0 md:mr-2" />
                                                    <span className="hidden md:inline">Create New Agent</span>
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent className="w-2xl max-w-3xl">
                                                <DialogHeader>
                                                    <DialogTitle>Create New Agent</DialogTitle>
                                                    <DialogDescription>
                                                        Set up a new AI agent with custom capabilities
                                                    </DialogDescription>
                                                </DialogHeader>
                                                <Form {...form}>
                                                    <form onSubmit={form.handleSubmit(createAgent)} className="space-y-4">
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
                                                                            className={'scrollbar-modern'}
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
                                                                    setIsCreateAgentDialogOpen(false);
                                                                }}
                                                            >
                                                                Cancel
                                                            </Button>
                                                            <Button type="submit" disabled={isCreatingAgent}>
                                                                {isCreatingAgent ? "Creating..." : "Create Agent"}
                                                            </Button>
                                                        </div>
                                                    </form>
                                                </Form>
                                            </DialogContent>
                                        </Dialog>

                                        {/* Edit Agent Dialog */}
                                        <Dialog open={isEditAgentDialogOpen} onOpenChange={setIsEditAgentDialogOpen}>
                                            <DialogContent className="w-2xl max-w-3xl">
                                                <DialogHeader>
                                                    <DialogTitle>Edit Agent</DialogTitle>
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
                                                                            className={'scrollbar-modern'}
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
                                                                    setSelectedAgent(null);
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
                                </div>

                                {isLoading ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                                        {[1, 2, 3].map((i) => (
                                            <Card key={i} className="shadow-card">
                                                <CardHeader className="pb-3">
                                                    <div className="flex items-center justify-between">
                                                        <div className="w-12 h-12 bg-muted rounded-full animate-pulse" />
                                                        <div className="w-16 h-6 bg-muted rounded animate-pulse" />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <div className="h-6 bg-muted rounded animate-pulse" />
                                                        <div className="h-4 bg-muted rounded animate-pulse" />
                                                    </div>
                                                </CardHeader>
                                                <CardContent>
                                                    <div className="grid grid-cols-2 gap-4">
                                                        {[1, 2, 3, 4].map((j) => (
                                                            <div key={j} className="h-4 bg-muted rounded animate-pulse" />
                                                        ))}
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                ) : userAgents && userAgents.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center py-16 px-4 animate-fade-in">
                                        <div className="relative mb-8">
                                            {/* AI Brain Avatar */}
                                            <div className="w-28 h-28 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center mb-4 animate-bounce">
                                                <Sparkles className="w-14 h-14 text-white" />
                                            </div>

                                            {/* Agent Bot Avatar */}
                                            <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center absolute -bottom-3 -right-3 animate-pulse">
                                                <Bot className="w-12 h-12 text-white" />
                                            </div>
                                        </div>

                                        <div className="text-center max-w-lg">
                                            <h3 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4 animate-slide-up">
                                                No AI Agents Yet
                                            </h3>
                                            <p className="text-gray-600 dark:text-gray-400 mb-8 leading-relaxed animate-slide-up-delay text-lg">
                                                Ready to unleash the power of AI? Create your first intelligent agent to automate tasks, assist users, and transform your workflow.
                                            </p>

                                            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up-delay-2">
                                                <Button
                                                    onClick={() => setIsCreateAgentDialogOpen(true)}
                                                    className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 py-4 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl text-lg"
                                                >
                                                    <Zap className="w-6 h-6 mr-3" />
                                                    Create Your First Agent
                                                </Button>

                                                <Button
                                                    variant="outline"
                                                    className="border-2 border-gray-300 dark:border-gray-600 hover:border-purple-500 dark:hover:border-purple-400 px-8 py-4 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 text-lg"
                                                >
                                                    <Sparkles className="w-6 h-6 mr-3" />
                                                    Explore Templates
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Decorative elements */}
                                        <div className="absolute top-16 left-16 w-3 h-3 bg-purple-400 rounded-full animate-ping opacity-75"></div>
                                        <div className="absolute top-24 right-24 w-4 h-4 bg-blue-400 rounded-full animate-ping opacity-75" style={{ animationDelay: '0.5s' }}></div>
                                        <div className="absolute bottom-24 left-24 w-3 h-3 bg-green-400 rounded-full animate-ping opacity-75" style={{ animationDelay: '1s' }}></div>
                                        <div className="absolute bottom-16 right-16 w-4 h-4 bg-emerald-400 rounded-full animate-ping opacity-75" style={{ animationDelay: '1.5s' }}></div>

                                        {/* Floating AI particles */}
                                        <div className="absolute top-32 left-1/4 w-2 h-2 bg-purple-300 rounded-full animate-ping opacity-60" style={{ animationDelay: '0.3s' }}></div>
                                        <div className="absolute top-40 right-1/3 w-2 h-2 bg-blue-300 rounded-full animate-ping opacity-60" style={{ animationDelay: '0.8s' }}></div>
                                        <div className="absolute bottom-32 left-1/3 w-2 h-2 bg-green-300 rounded-full animate-ping opacity-60" style={{ animationDelay: '1.2s' }}></div>
                                        <div className="absolute bottom-40 right-1/4 w-2 h-2 bg-emerald-300 rounded-full animate-ping opacity-60" style={{ animationDelay: '1.7s' }}></div>
                                    </div>
                                ) : (
                                    <div className="w-full">
                                        <div className="relative">
                                            {/* Grid View */}
                                            <div className={`
                                                transition-all duration-500 ease-in-out
                                                ${viewMode === 'grid' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 absolute inset-0 pointer-events-none'}
                                            `}>
                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                    {filteredAgents.map((agent, index) => (
                                                        viewMode === 'grid' ? (
                                                            // Grid View Card
                                                            <Card
                                                                key={agent.id}
                                                                className="shadow-card hover:shadow-card-hover transition-all duration-500 ease-in-out cursor-pointer group relative animate-in fade-in-0 slide-in-from-bottom-4"
                                                                style={{ animationDelay: `${index * 100}ms` }}
                                                                onClick={() => handleConnectToAgent(agent)}
                                                            >
                                                                <CardHeader className="pb-4">
                                                                    <div className="flex items-center justify-between mb-4">
                                                                        <Avatar className="w-14 h-14">
                                                                            <AvatarImage src={agent.avatar ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(agent?.name)}&background=0D8ABC&color=fff`} />
                                                                            <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                                                                                {agent.name.split(' ').map(n => n[0]).join('')}
                                                                            </AvatarFallback>
                                                                        </Avatar>
                                                                        <Badge variant={agent.status === 'active' ? 'default' : 'secondary'}>
                                                                            {agent.status || 'active'}
                                                                        </Badge>
                                                                    </div>
                                                                    <CardTitle className="group-hover:text-primary transition-colors mb-3 text-lg">
                                                                        {agent.name}
                                                                    </CardTitle>
                                                                    <CardDescription className="line-clamp-3 min-h-[4rem] text-sm leading-relaxed">
                                                                        {agent.description}
                                                                    </CardDescription>
                                                                </CardHeader>
                                                                <CardContent className="space-y-4">
                                                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                                                        <div className="flex items-center space-x-2">
                                                                            <Workflow className="w-4 h-4 text-muted-foreground" />
                                                                            <span>{agent.workflows?.length || 0} workflows</span>
                                                                        </div>
                                                                        <div className="flex items-center space-x-2">
                                                                            <MessageSquare className="w-4 h-4 text-muted-foreground" />
                                                                            <span>-</span>
                                                                        </div>
                                                                        <div className="flex items-center space-x-2">
                                                                            <Users className="w-4 h-4 text-muted-foreground" />
                                                                            <span>-</span>
                                                                        </div>
                                                                        <div className="flex items-center space-x-2">
                                                                            <FolderOpen className="w-4 h-4 text-muted-foreground" />
                                                                            <span>-</span>
                                                                        </div>
                                                                    </div>
                                                                </CardContent>

                                                                {/* Hover Overlay with Connect/Edit/Delete Buttons */}
                                                                <div className="absolute inset-0 bg-black/50 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-300 rounded-lg flex items-center justify-center">
                                                                    <div className="flex space-x-2">
                                                                        <Button
                                                                            size="sm"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleConnectToAgent(agent);
                                                                            }}
                                                                            className="bg-green-600 hover:bg-green-700 text-white shadow-lg hover:scale-105 transition-all duration-200"
                                                                        >
                                                                            <Wifi className="w-4 h-4 mr-1" />
                                                                            Connect
                                                                        </Button>
                                                                        <Button
                                                                            size="sm"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleEditAgent(agent);
                                                                            }}
                                                                            className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:scale-105 transition-all duration-200"
                                                                        >
                                                                            <Edit className="w-4 h-4 mr-1" />
                                                                            Edit
                                                                        </Button>
                                                                        <Button
                                                                            size="sm"
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleDeleteAgent(agent);
                                                                            }}
                                                                            className="bg-red-600 hover:bg-red-700 text-white shadow-lg hover:scale-105 transition-all duration-200"
                                                                        >
                                                                            <Trash2 className="w-4 h-4 mr-1" />
                                                                            Delete
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </Card>
                                                        ) : null
                                                    ))}
                                                </div>
                                            </div>

                                            {/* List View */}
                                            <div className={`
                                                transition-all duration-500 ease-in-out
                                                ${viewMode === 'list' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 absolute inset-0 pointer-events-none'}
                                            `}>
                                                <div className="space-y-4">
                                                    {filteredAgents.map((agent, index) => (
                                                        viewMode === 'list' ? (
                                                            // List View Card
                                                            <Card
                                                                key={agent.id}
                                                                className="shadow-card transition-all duration-500 ease-in-out animate-in fade-in-0 slide-in-from-bottom-4"
                                                                style={{ animationDelay: `${index * 100}ms` }}
                                                            >
                                                                <CardContent className="p-6">
                                                                    <div className="flex items-center justify-between">
                                                                        <div className="flex items-center space-x-4 flex-1">
                                                                            <Avatar className="w-12 h-12">
                                                                                <AvatarImage src={agent.avatar ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(agent?.name)}&background=0D8ABC&color=fff`} />
                                                                                <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                                                                                    {agent.name.split(' ').map(n => n[0]).join('')}
                                                                                </AvatarFallback>
                                                                            </Avatar>
                                                                            <div className="flex-1 min-w-0">
                                                                                <div className="flex items-center space-x-3 mb-2">
                                                                                    <h3 className="text-lg font-semibold truncate">{agent.name}</h3>
                                                                                    <Badge variant={agent.status === 'active' ? 'default' : 'secondary'}>
                                                                                        {agent.status || 'active'}
                                                                                    </Badge>
                                                                                </div>
                                                                                <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-3">
                                                                                    {agent.description}
                                                                                </p>
                                                                                <div className="flex items-center justify-between text-sm text-muted-foreground">
                                                                                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                                                                                        <Workflow className="w-4 h-4 flex-shrink-0" />
                                                                                        <span className="truncate">{agent.workflows?.length || 0} workflows</span>
                                                                                    </div>
                                                                                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                                                                                        <MessageSquare className="w-4 h-4 flex-shrink-0" />
                                                                                        <span className="truncate">-</span>
                                                                                    </div>
                                                                                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                                                                                        <Users className="w-4 h-4 flex-shrink-0" />
                                                                                        <span className="truncate">-</span>
                                                                                    </div>
                                                                                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                                                                                        <FolderOpen className="w-4 h-4 flex-shrink-0" />
                                                                                        <span className="truncate">-</span>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex items-center space-x-2 ml-4">
                                                                            <Button
                                                                                size="sm"
                                                                                onClick={() => handleConnectToAgent(agent)}
                                                                                className="bg-green-600 hover:bg-green-700 text-white"
                                                                            >
                                                                                <Wifi className="w-4 h-4 mr-1" />
                                                                                Connect
                                                                            </Button>
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                onClick={() => handleEditAgent(agent)}
                                                                            >
                                                                                <Edit className="w-4 h-4 mr-1" />
                                                                                Edit
                                                                            </Button>
                                                                            <Button
                                                                                size="sm"
                                                                                variant="outline"
                                                                                onClick={() => handleDeleteAgent(agent)}
                                                                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                                            >
                                                                                <Trash2 className="w-4 h-4 mr-1" />
                                                                                Delete
                                                                            </Button>
                                                                        </div>
                                                                    </div>
                                                                </CardContent>
                                                            </Card>
                                                        ) : null
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="profile" className="space-y-6">
                        <Card className="shadow-card">
                            <CardHeader>
                                <CardTitle>Profile Settings</CardTitle>
                                <CardDescription>Manage your account information</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center space-x-4">
                                    <Avatar className="w-20 h-20">
                                        <AvatarImage src={user?.picture} />
                                        <AvatarFallback
                                            className="text-lg">{user?.name?.charAt(0) || 'U'}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <h3 className="font-medium">{user?.name || 'User'}</h3>
                                        <p className="text-sm text-muted-foreground">{user?.email || 'user@example.com'}</p>
                                        <Button variant="outline" size="sm" className="mt-2">
                                            Change Avatar
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="settings" className="space-y-6">
                        <Card className="shadow-card">
                            <CardHeader>
                                <CardTitle>Application Settings</CardTitle>
                                <CardDescription>Configure your agent management preferences</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <h4 className="font-medium">Notifications</h4>
                                    <p className="text-sm text-muted-foreground">
                                        Manage how you receive notifications from your agents
                                    </p>
                                </div>
                                <div className="space-y-2">
                                    <h4 className="font-medium">API Configuration</h4>
                                    <p className="text-sm text-muted-foreground">
                                        Configure API endpoints and authentication
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Delete Agent Confirmation Dialog */}
            <Dialog open={isDeleteAgentDialogOpen} onOpenChange={setIsDeleteAgentDialogOpen}>
                <DialogContent className="max-w-md">
                    <div className="flex flex-col items-center text-center space-y-6 py-6">
                        {/* Animated Warning Icon */}
                        <div className="relative">
                            <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center animate-pulse">
                                <AlertTriangle className="w-10 h-10 text-red-600 dark:text-red-400" />
                            </div>
                            {/* Pulsing ring effect */}
                            <div className="absolute inset-0 w-20 h-20 border-2 border-red-300 dark:border-red-700 rounded-full animate-ping opacity-75"></div>
                        </div>

                        {/* Agent Icon with Delete Animation */}
                        <div className="relative">
                            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                                <Bot className="w-8 h-8 text-gray-600 dark:text-gray-400" />
                            </div>
                            {/* Animated delete line */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-full h-0.5 bg-red-500 transform rotate-45 animate-pulse"></div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                                Delete Agent
                            </DialogTitle>
                            <DialogDescription className="text-gray-600 dark:text-gray-400">
                                Are you sure you want to delete <span className="font-semibold text-gray-900 dark:text-gray-100">"{selectedAgent?.name}"</span>?
                            </DialogDescription>
                            <p className="text-sm text-gray-500 dark:text-gray-500">
                                This action cannot be undone. All conversations, workflows, and files associated with this agent will be permanently deleted.
                            </p>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex space-x-3 w-full">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setIsDeleteAgentDialogOpen(false);
                                    setSelectedAgent(null);
                                }}
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={deleteAgent}
                                disabled={isDeletingAgent}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                            >
                                {isDeletingAgent ? (
                                    <div className="flex items-center space-x-2">
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        <span>Deleting...</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center space-x-2">
                                        <Trash2 className="w-4 h-4" />
                                        <span>Delete</span>
                                    </div>
                                )}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Connection UI */}
            <ConnectionUI
                isVisible={isConnecting}
                agentName={connectingAgent?.name}
                onComplete={handleConnectionComplete}
            />
        </div>
    );
};

export default Dashboard;
