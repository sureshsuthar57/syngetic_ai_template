import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
    AlertTriangle,
    Download,
    Edit,
    Grid3X3,
    List,
    Play,
    Plus,
    Settings,
    Trash2,
    Upload,
    Workflow,
    Zap
} from "lucide-react";
import { ReactFlowProvider } from '@xyflow/react';
import { useToast } from "@/hooks/use-toast";
import { ApiWorkflow, CombinedWorkflow } from "@/services/workflowService";
import { Skeleton } from "@/components/ui/skeleton";
import ExpandableSearch from "./ExpandableSearch";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useExternalApiService } from '@/services/useExternalApiService';

interface SharedWorkflowManagerProps {
    agentId: string;
    username: string;
}

// Form schema for workflow details
const workflowFormSchema = z.object({
    name: z.string().min(1, "Workflow name is required"),
    description: z.string().min(1, "Workflow description is required"),
});

const SharedWorkflowManager = ({ agentId, username }: SharedWorkflowManagerProps) => {
    const navigate = useNavigate();
    const [workflows, setWorkflows] = useState<CombinedWorkflow[]>([]);
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [workflowToEdit, setWorkflowToEdit] = useState<CombinedWorkflow | null>(null);
    const [loading, setLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [newWorkflow, setNewWorkflow] = useState({
        name: "",
        description: ""
    });
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [workflowToDelete, setWorkflowToDelete] = useState<CombinedWorkflow | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
    const [exportingWorkflowId, setExportingWorkflowId] = useState<string | null>(null);
    const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [fileError, setFileError] = useState<string | null>(null);
    const [isFileValid, setIsFileValid] = useState(false);
    const [isImportLoading, setIsImportLoading] = useState(false);
    const [sortBy, setSortBy] = useState<'name' | 'name-desc' | 'date' | 'date-desc'>('date');
    const { toast } = useToast();
    const { get, post, put, delete: deleteRequest } = useExternalApiService(username);

    const form = useForm<z.infer<typeof workflowFormSchema>>({
        resolver: zodResolver(workflowFormSchema),
        defaultValues: {
            name: "",
            description: "",
        },
    });

    // Convert API workflow to combined workflow
    const convertApiWorkflowToCombinedWorkflow = (apiWorkflow: ApiWorkflow): CombinedWorkflow => {
        return {
            id: apiWorkflow.workflow_id,
            name: apiWorkflow.name,
            description: apiWorkflow.description || '',
            status: apiWorkflow.status as 'active' | 'paused' | 'draft',
            triggers: 0, // Default values since not in API
            actions: 0,
            lastRun: 'Never',
            success_rate: '0%',
            isApiWorkflow: true,
            originalApiWorkflow: apiWorkflow
        };
    };

    const handleCreateWorkflow = async () => {
        if (!newWorkflow.name.trim()) return;

        try {
            setLoading(true);
            await post(`/agent/${agentId}/workflow`, newWorkflow);
            await getAgentWorkflows();
            setNewWorkflow({ name: "", description: "" });
            setIsCreateDialogOpen(false);
            toast({
                title: "Success",
                description: "Workflow created successfully",
                variant: "default"
            });
        } catch (error) {
            console.error('Error creating workflow:', error);
            toast({
                title: "Error",
                description: "Failed to create workflow",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const handleEditWorkflow = async (values: z.infer<typeof workflowFormSchema>) => {
        if (!workflowToEdit) return;

        try {
            setIsEditing(true);
            await put(`/agent/${agentId}/workflow/${workflowToEdit.id}`, {
                name: values.name,
                description: values.description,
            });

            setWorkflows(workflows.map(workflow =>
                workflow.id === workflowToEdit.id
                    ? { ...workflow, name: values.name, description: values.description }
                    : workflow
            ));

            toast({
                title: "Success",
                description: "Workflow updated successfully",
                variant: "default"
            });

            form.reset();
            setIsEditDialogOpen(false);
            setWorkflowToEdit(null);
        } catch (error) {
            console.error('Error updating workflow:', error);
            toast({
                title: "Error",
                description: "Failed to update workflow",
                variant: "destructive"
            });
        } finally {
            setIsEditing(false);
        }
    };

    const openEditDialog = (workflow: CombinedWorkflow) => {
        setWorkflowToEdit(workflow);
        form.reset({
            name: workflow.name,
            description: workflow.description,
        });
        setIsEditDialogOpen(true);
    };

    // Load view mode from localStorage on component mount
    useEffect(() => {
        const savedViewMode = localStorage.getItem('workflowViewMode') as 'grid' | 'list';
        if (savedViewMode) {
            setViewMode(savedViewMode);
        }
    }, []);

    // Save view mode to localStorage when it changes
    const handleViewModeChange = (mode: 'grid' | 'list') => {
        setViewMode(mode);
        localStorage.setItem('workflowViewMode', mode);
    };

    const handleExportWorkflow = async (workflow: CombinedWorkflow) => {
        try {
            setExportingWorkflowId(workflow.id);
            const exportData = await get(`/agent/${agentId}/workflow/${workflow.id}/export`);
            const jsonString = JSON.stringify(exportData.data, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });

            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${workflow.name}.json`;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast({
                title: "Export Successful",
                description: `Workflow "${workflow.name}" has been exported successfully.`,
            });
        } catch (error) {
            console.error('Error exporting workflow:', error);
            toast({
                title: "Export Failed",
                description: "Failed to export workflow. Please try again.",
                variant: "destructive",
            });
        } finally {
            setExportingWorkflowId(null);
        }
    };

    const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        setFileError(null);
        setIsFileValid(false);
        setSelectedFile(null);

        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.json')) {
            setFileError("Please select a JSON file only.");
            return;
        }

        try {
            const fileContent = await file.text();
            let workflowData;
            try {
                workflowData = JSON.parse(fileContent);
            } catch (parseError) {
                setFileError("Invalid JSON file format.");
                return;
            }

            if (!validateWorkflowData(workflowData)) {
                setFileError("Invalid file format. Please select a proper JSON file to import workflow.");
                return;
            }

            setSelectedFile(file);
            setIsFileValid(true);
            setFileError(null);
        } catch (error) {
            setFileError("Error reading file. Please try again.");
        }
    };

    const validateWorkflowData = (data: any): boolean => {
        if (!data || typeof data !== 'object') {
            return false;
        }

        const requiredKeys = ['description', 'name', 'nodes'];
        for (const key of requiredKeys) {
            if (!(key in data)) {
                return false;
            }
        }

        if (typeof data.description !== 'string' ||
            typeof data.name !== 'string' ||
            !Array.isArray(data.nodes)) {
            return false;
        }

        return true;
    };

    const handleImportWorkflow = async () => {
        if (!selectedFile || !isFileValid) {
            return;
        }

        try {
            setIsImporting(true);
            setIsImportLoading(true);

            const fileContent = await selectedFile.text();
            const workflowData = JSON.parse(fileContent);

            await post(`/agent/${agentId}/workflow/import`, workflowData);
            await getAgentWorkflows();

            setIsImportDialogOpen(false);
            setSelectedFile(null);
            setFileError(null);
            setIsFileValid(false);

            toast({
                title: "Import Successful",
                description: `Workflow "${workflowData.name}" has been imported successfully.`,
            });
        } catch (error) {
            console.error('Error importing workflow:', error);
            toast({
                title: "Import Failed",
                description: "Failed to import workflow. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsImporting(false);
            setIsImportLoading(false);
        }
    };

    // Filter and sort workflows based on search query and sort option
    const filteredWorkflows = useMemo(() => {
        let filtered = workflows.filter(workflow =>
            workflow.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            workflow.description.toLowerCase().includes(searchQuery.toLowerCase())
        );

        filtered.sort((a, b) => {
            switch (sortBy) {
                case 'name':
                    return a.name.localeCompare(b.name);
                case 'name-desc':
                    return b.name.localeCompare(a.name);
                case 'date':
                    const aTs = a.originalApiWorkflow?._ts || 0;
                    const bTs = b.originalApiWorkflow?._ts || 0;
                    return aTs - bTs;
                case 'date-desc':
                default:
                    const aTsDesc = a.originalApiWorkflow?._ts || 0;
                    const bTsDesc = b.originalApiWorkflow?._ts || 0;
                    return bTsDesc - aTsDesc;
            }
        });

        return filtered;
    }, [workflows, searchQuery, sortBy]);

    const toggleWorkflowStatus = async (workflowId: string) => {
        try {
            const workflow = workflows.find(w => w.id === workflowId);
            if (!workflow) return;

            const newStatus = workflow.status === 'active' ? 'paused' : 'active';
            await put(`/agent/${agentId}/workflow/${workflowId}/status`, { status: newStatus });

            setWorkflows(workflows.map(w =>
                w.id === workflowId
                    ? { ...w, status: newStatus }
                    : w
            ));
        } catch (error) {
            console.error('Error toggling workflow status:', error);
            toast({
                title: "Error",
                description: "Failed to toggle workflow status",
                variant: "destructive"
            });
        }
    };

    // Fetch workflows from API
    const getAgentWorkflows = useCallback(async () => {
        try {
            setLoading(true);
            const response = await get<ApiWorkflow[]>(`/agent/${agentId}/workflows`);
            const data = response.data;

            console.log('Agent Workflows:', data);

            const apiWorkflows = data.map(convertApiWorkflowToCombinedWorkflow);
            setWorkflows(apiWorkflows);

        } catch (error) {
            console.error('Error fetching agent workflows:', error);

            let errorMessage = "Failed to load workflows";
            let errorTitle = "Network Error";

            if (error?.code === 'ERR_NETWORK' || error?.message === 'Network Error') {
                errorTitle = "Network Connection Error";
                errorMessage = "Unable to connect to the API server. Please check your internet connection and try again.";
            } else if (error?.response?.status === 401) {
                errorTitle = "Authentication Error";
                errorMessage = "Please log in again to access workflows.";
            } else if (error?.response?.status === 403) {
                errorTitle = "Access Denied";
                errorMessage = "You don't have permission to access these workflows.";
            } else if (error?.response?.status >= 500) {
                errorTitle = "Server Error";
                errorMessage = "The server is experiencing issues. Please try again later.";
            }

            toast({
                title: errorTitle,
                description: errorMessage,
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    }, [agentId, get, toast]);

    useEffect(() => {
        if (agentId) {
            getAgentWorkflows();
        }
    }, [agentId, getAgentWorkflows]);

    const confirmDeleteWorkflow = (workflow: CombinedWorkflow) => {
        setWorkflowToDelete(workflow);
        setIsDeleteDialogOpen(true);
    };

    const deleteWorkflow = async () => {
        if (!workflowToDelete) return;

        try {
            setIsDeleting(true);
            await deleteRequest(`/agent/${agentId}/workflow/${workflowToDelete.id}`);
            setWorkflows(workflows.filter(workflow => workflow.id !== workflowToDelete.id));
            toast({
                title: "Success",
                description: "Workflow deleted successfully",
                variant: "default"
            });
            setIsDeleteDialogOpen(false);
            setWorkflowToDelete(null);
        } catch (error) {
            console.error('Error deleting workflow:', error);
            toast({
                title: "Error",
                description: "Failed to delete workflow",
                variant: "destructive"
            });
        } finally {
            setIsDeleting(false);
        }
    };

    // Handle edit workflow - navigate to the dedicated route
    const handleEditWorkflowNavigate = (workflowId: string) => {
        navigate(`/agent/${agentId}/workflow/${workflowId}/shared/${username}`);
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col space-y-5 items-center justify-between w-full">
                <div className="flex items-center justify-between w-full">
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold">Workflows</h2>
                        <p className="text-muted-foreground">Automate agent behaviors and responses</p>
                    </div>
                    <div className="flex items-center space-x-2 flex-shrink-0">
                        {/* Search Component */}
                        <ExpandableSearch
                            placeholder="Search workflows..."
                            onSearch={setSearchQuery}
                            className="flex-shrink-0"
                        />

                        {/* View Toggle */}
                        <div className="flex items-center border border-border rounded-lg p-1 relative overflow-hidden bg-muted/20">
                            <div
                                className={`
                  absolute top-1 bottom-1 bg-primary rounded-md transition-all duration-500 ease-out
                  ${viewMode === 'grid' ? 'left-1 w-8' : 'left-9 w-8'}
                  shadow-lg shadow-primary/25
                `}
                            />

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewModeChange('grid')}
                                className={`
                  relative z-10 p-2 h-8 w-8 transition-all duration-300 ease-out
                  ${viewMode === 'grid'
                                        ? 'text-primary-foreground scale-105'
                                        : 'text-muted-foreground hover:text-foreground hover:scale-105'
                                    }
                `}
                            >
                                <Grid3X3
                                    className={`w-4 h-4 transition-transform duration-300 ${viewMode === 'grid' ? 'scale-110' : ''}`} />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewModeChange('list')}
                                className={`
                  relative z-10 p-2 h-8 w-8 transition-all duration-300 ease-out
                  ${viewMode === 'list'
                                        ? 'text-primary-foreground scale-105'
                                        : 'text-muted-foreground hover:text-foreground hover:scale-105'
                                    }
                `}
                            >
                                <List
                                    className={`w-4 h-4 transition-transform duration-300 ${viewMode === 'list' ? 'scale-110' : ''}`} />
                            </Button>
                        </div>

                        {/* Sort Button */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 w-8 p-0 border-border hover:bg-accent hover:border-accent-foreground/20 hover:shadow-md transition-all duration-200 hover:scale-105 data-[state=open]:bg-accent data-[state=open]:border-accent-foreground/20 data-[state=open]:shadow-md"
                                >
                                    <div className="relative w-4 h-4">
                                        <svg
                                            className="w-4 h-4"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            viewBox="0 0 24 24"
                                        >
                                            <defs>
                                                <linearGradient id="sortGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                                                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.8" />
                                                    <stop offset="100%" stopColor="currentColor" stopOpacity="0.4" />
                                                </linearGradient>
                                            </defs>
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                d="M8 9l4-4 4 4"
                                                stroke="url(#sortGradient)"
                                                className="opacity-80"
                                            />
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                d="M8 15l4 4 4-4"
                                                stroke="url(#sortGradient)"
                                                className="opacity-60"
                                            />
                                            <circle cx="12" cy="6" r="1" fill="currentColor" opacity="0.3" />
                                            <circle cx="12" cy="18" r="1" fill="currentColor" opacity="0.3" />
                                        </svg>
                                    </div>
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end"
                                className="w-48 z-[9999] bg-background border border-border shadow-xl">
                                <DropdownMenuItem
                                    onClick={() => setSortBy('name')}
                                    className={`cursor-pointer transition-colors duration-200 ${sortBy === 'name' ? 'bg-accent text-accent-foreground border-l-2 border-primary' : 'hover:bg-accent text-foreground'
                                        }`}
                                >
                                    By Name
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => setSortBy('name-desc')}
                                    className={`cursor-pointer transition-colors duration-200 ${sortBy === 'name-desc' ? 'bg-accent text-accent-foreground border-l-2 border-primary' : 'hover:bg-accent text-foreground'
                                        }`}
                                >
                                    By Name Desc
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => setSortBy('date')}
                                    className={`cursor-pointer transition-colors duration-200 ${sortBy === 'date' ? 'bg-accent text-accent-foreground border-l-2 border-primary' : 'hover:bg-accent text-foreground'
                                        }`}
                                >
                                    By Date
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => setSortBy('date-desc')}
                                    className={`cursor-pointer transition-colors duration-200 ${sortBy === 'date-desc' ? 'bg-accent text-accent-foreground border-l-2 border-primary' : 'hover:bg-accent text-foreground'
                                        }`}
                                >
                                    By Date Desc
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        {/* Create and Import Workflow Buttons */}
                        <div className="flex items-center space-x-2">
                            {/* Create Workflow Button */}
                            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button className="bg-gradient-primary hover:opacity-90" size="sm">
                                        <Plus className="w-4 h-4 mr-0 md:mr-2" />
                                        <span className="hidden md:inline">Create Workflow</span>
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Create New Workflow</DialogTitle>
                                        <DialogDescription>
                                            Set up a new automated workflow for your agent
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                        <div>
                                            <label className="text-sm font-medium">Workflow Name</label>
                                            <Input
                                                placeholder="Enter workflow name"
                                                value={newWorkflow.name}
                                                onChange={(e) => setNewWorkflow({ ...newWorkflow, name: e.target.value })}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-sm font-medium">Description</label>
                                            <Textarea
                                                placeholder="Describe what this workflow does"
                                                value={newWorkflow.description}
                                                onChange={(e) => setNewWorkflow({
                                                    ...newWorkflow,
                                                    description: e.target.value
                                                })}
                                            />
                                        </div>
                                        <div className="flex justify-end space-x-2">
                                            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}
                                                disabled={loading}>
                                                Cancel
                                            </Button>
                                            <Button onClick={handleCreateWorkflow}
                                                disabled={loading || !newWorkflow.name.trim()}>
                                                {loading ? "Creating..." : "Create Workflow"}
                                            </Button>
                                        </div>
                                    </div>
                                </DialogContent>
                            </Dialog>

                            {/* Import Workflow Button */}
                            <Dialog open={isImportDialogOpen} onOpenChange={(open) => {
                                setIsImportDialogOpen(open);
                                if (!open) {
                                    setSelectedFile(null);
                                    setFileError(null);
                                    setIsFileValid(false);
                                    setIsImporting(false);
                                    setIsImportLoading(false);
                                }
                            }}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="sm"
                                        className="border-slate-300 hover:bg-slate-50 hover:text-slate-900">
                                        <Upload className="w-4 h-4 mr-0 md:mr-2" />
                                        <span className="hidden md:inline">Import</span>
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Import Workflow</DialogTitle>
                                        <DialogDescription>
                                            Select a JSON file to import a workflow
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                        <div>
                                            <label htmlFor="file-input" className="block text-sm font-medium mb-2">
                                                Select JSON File
                                            </label>
                                            <Input
                                                id="file-input"
                                                type="file"
                                                accept=".json"
                                                onChange={handleFileSelect}
                                                className={`w-full cursor-pointer transition-all duration-200 hover:border-blue-400 hover:shadow-md hover:scale-[1.02] ${fileError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : isFileValid ? 'border-green-500 focus:border-green-500 focus:ring-green-500' : ''}`}
                                            />
                                            {selectedFile && isFileValid && (
                                                <p className="text-sm text-green-600 mt-2 flex items-center">
                                                    <svg className="w-4 h-4 mr-1" fill="currentColor"
                                                        viewBox="0 0 20 20">
                                                        <path fillRule="evenodd"
                                                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                                            clipRule="evenodd" />
                                                    </svg>
                                                    Valid file: {selectedFile.name}
                                                </p>
                                            )}
                                            {fileError && (
                                                <p className="text-sm text-red-600 mt-2 flex items-center">
                                                    <svg className="w-4 h-4 mr-1" fill="currentColor"
                                                        viewBox="0 0 20 20">
                                                        <path fillRule="evenodd"
                                                            d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                                            clipRule="evenodd" />
                                                    </svg>
                                                    {fileError}
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex justify-end space-x-2">
                                            <Button variant="outline" onClick={() => {
                                                setIsImportDialogOpen(false);
                                                setSelectedFile(null);
                                                setFileError(null);
                                                setIsFileValid(false);
                                                setIsImporting(false);
                                                setIsImportLoading(false);
                                            }} disabled={isImporting}>
                                                Cancel
                                            </Button>
                                            <Button
                                                onClick={handleImportWorkflow}
                                                disabled={isImporting || !isFileValid}
                                                className={!isFileValid ? 'opacity-50 cursor-not-allowed' : ''}
                                            >
                                                {isImporting ? "Importing..." : "Import Workflow"}
                                            </Button>
                                        </div>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="space-y-4 w-full">
                        {[...Array(3)].map((_, index) => (
                            <Card key={index} className="shadow-card">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-4 flex-1">
                                            <Skeleton className="w-12 h-12 rounded-lg" />
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center space-x-3 mb-2">
                                                    <Skeleton className="h-6 w-32" />
                                                    <Skeleton className="h-6 w-16 rounded-full" />
                                                </div>
                                                <Skeleton className="h-4 w-full mb-3" />
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                                                        <Skeleton className="w-4 h-4" />
                                                        <Skeleton className="h-4 w-20" />
                                                    </div>
                                                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                                                        <Skeleton className="w-4 h-4" />
                                                        <Skeleton className="h-4 w-20" />
                                                    </div>
                                                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                                                        <Skeleton className="w-4 h-4" />
                                                        <Skeleton className="h-4 w-20" />
                                                    </div>
                                                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                                                        <Skeleton className="w-4 h-4" />
                                                        <Skeleton className="h-4 w-20" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center space-x-2 ml-4">
                                            <Skeleton className="h-8 w-16" />
                                            <Skeleton className="h-8 w-20" />
                                            <Skeleton className="h-8 w-20" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : filteredWorkflows.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 px-4 animate-fade-in">
                        <div className="relative mb-8">
                            <div
                                className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4 animate-bounce">
                                <Zap className="w-12 h-12 text-white" />
                            </div>
                            <div
                                className="w-20 h-20 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center absolute -bottom-2 -right-2 animate-pulse">
                                <Workflow className="w-10 h-10 text-white" />
                            </div>
                        </div>

                        <div className="text-center max-w-md">
                            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4 animate-slide-up">
                                No Workflows Yet
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-8 leading-relaxed animate-slide-up-delay">
                                Your agent is ready to automate! Create workflows to streamline processes and enhance
                                user interactions with intelligent automation.
                            </p>

                            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up-delay-2">
                                <Button
                                    onClick={() => setIsCreateDialogOpen(true)}
                                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
                                >
                                    <Plus className="w-5 h-5 mr-2" />
                                    Create Your First Workflow
                                </Button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="w-full">
                        <div className="relative min-h-[400px]">
                            {/* Grid View */}
                            <div className={`
                transition-all duration-500 ease-out
                ${viewMode === 'grid'
                                    ? 'opacity-100 translate-y-0 scale-100'
                                    : 'opacity-0 translate-y-8 scale-95 absolute inset-0 pointer-events-none'
                                }
              `}>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {filteredWorkflows.map((workflow) => (
                                        viewMode === 'grid' ? (
                                            <Card
                                                key={workflow.id}
                                                className="shadow-card hover:shadow-card-hover transition-all duration-300 ease-out cursor-pointer group relative hover:scale-[1.02] hover:shadow-xl"
                                            >
                                                <CardHeader className="pb-4">
                                                    <div className="flex items-center justify-between mb-4">
                                                        <div
                                                            className="w-14 h-14 bg-gradient-primary rounded-lg flex items-center justify-center">
                                                            <Workflow className="w-7 h-7 text-primary-foreground" />
                                                        </div>
                                                        <Badge
                                                            variant={workflow.status === 'active' ? 'default' : 'secondary'}>
                                                            {workflow.status}
                                                        </Badge>
                                                    </div>
                                                    <CardTitle
                                                        className="group-hover:text-primary transition-colors mb-3 text-lg">
                                                        {workflow.name}
                                                    </CardTitle>
                                                    <CardDescription
                                                        className="line-clamp-3 min-h-[4rem] text-sm leading-relaxed">
                                                        {workflow.description}
                                                    </CardDescription>
                                                </CardHeader>
                                                <CardContent className="space-y-4">
                                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                                        <div className="flex items-center space-x-2">
                                                            <Zap className="w-4 h-4 text-muted-foreground" />
                                                            <span>{workflow.triggers} triggers</span>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <Settings className="w-4 h-4 text-muted-foreground" />
                                                            <span>{workflow.actions} actions</span>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <Play className="w-4 h-4 text-muted-foreground" />
                                                            <span className="truncate">{workflow.lastRun}</span>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <Zap className="w-4 h-4 text-green-600" />
                                                            <span
                                                                className="text-green-600">{workflow.success_rate}</span>
                                                        </div>
                                                    </div>
                                                </CardContent>

                                                {/* Hover Overlay with Action Buttons */}
                                                <div
                                                    className="absolute inset-0 bg-black/50 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-300 rounded-lg flex items-center justify-center p-2">
                                                    <div
                                                        className="grid grid-cols-2 gap-3 lg:flex lg:flex-nowrap lg:gap-4 lg:justify-center max-w-full">
                                                        <Button
                                                            size="sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleEditWorkflowNavigate(workflow.id);
                                                            }}
                                                            className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:scale-105 transition-all duration-200 text-xs sm:text-sm px-2 sm:px-3"
                                                        >
                                                            <Settings className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                                                            <span className="hidden sm:inline">Edit</span>
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                openEditDialog(workflow);
                                                            }}
                                                            className="bg-green-600 hover:bg-green-700 text-white shadow-lg hover:scale-105 transition-all duration-200 text-xs sm:text-sm px-2 sm:px-3"
                                                        >
                                                            <Edit className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                                                            <span className="hidden sm:inline">Details</span>
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleExportWorkflow(workflow);
                                                            }}
                                                            disabled={exportingWorkflowId === workflow.id}
                                                            className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg hover:scale-105 transition-all duration-200 text-xs sm:text-sm px-2 sm:px-3"
                                                        >
                                                            {exportingWorkflowId === workflow.id ? (
                                                                <div
                                                                    className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-white border-t-transparent rounded-full animate-spin sm:mr-1" />
                                                            ) : (
                                                                <Download className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                                                            )}
                                                            <span className="hidden sm:inline">Export</span>
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                confirmDeleteWorkflow(workflow);
                                                            }}
                                                            className="bg-red-600 hover:bg-red-700 text-white shadow-lg hover:scale-105 transition-all duration-200 text-xs sm:text-sm px-2 sm:px-3"
                                                        >
                                                            <Trash2 className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" />
                                                            <span className="hidden sm:inline">Delete</span>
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
                transition-all duration-500 ease-out
                ${viewMode === 'list'
                                    ? 'opacity-100 translate-y-0 scale-100'
                                    : 'opacity-0 translate-y-8 scale-95 absolute inset-0 pointer-events-none'
                                }
              `}>
                                <div className="space-y-4">
                                    {filteredWorkflows.map((workflow) => (
                                        viewMode === 'list' ? (
                                            <Card
                                                key={workflow.id}
                                                className="shadow-card transition-all duration-300 ease-out hover:scale-[1.01] hover:shadow-xl"
                                            >
                                                <CardContent className="p-6">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center space-x-4 flex-1">
                                                            <div
                                                                className="w-12 h-12 bg-gradient-primary rounded-lg flex items-center justify-center">
                                                                <Workflow className="w-6 h-6 text-primary-foreground" />
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="flex items-center space-x-3 mb-2">
                                                                    <h3 className="text-lg font-semibold truncate">{workflow.name}</h3>
                                                                    <Badge
                                                                        variant={workflow.status === 'active' ? 'default' : 'secondary'}>
                                                                        {workflow.status}
                                                                    </Badge>
                                                                </div>
                                                                <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-3">
                                                                    {workflow.description}
                                                                </p>
                                                                <div
                                                                    className="flex items-center justify-between text-sm text-muted-foreground">
                                                                    <div
                                                                        className="flex items-center space-x-2 min-w-0 flex-1">
                                                                        <Zap className="w-4 h-4 flex-shrink-0" />
                                                                        <span
                                                                            className="truncate">{workflow.triggers} triggers</span>
                                                                    </div>
                                                                    <div
                                                                        className="flex items-center space-x-2 min-w-0 flex-1">
                                                                        <Settings className="w-4 h-4 flex-shrink-0" />
                                                                        <span
                                                                            className="truncate">{workflow.actions} actions</span>
                                                                    </div>
                                                                    <div
                                                                        className="flex items-center space-x-2 min-w-0 flex-1">
                                                                        <Play className="w-4 h-4 flex-shrink-0" />
                                                                        <span
                                                                            className="truncate">{workflow.lastRun}</span>
                                                                    </div>
                                                                    <div
                                                                        className="flex items-center space-x-2 min-w-0 flex-1">
                                                                        <Zap
                                                                            className="w-4 h-4 flex-shrink-0 text-green-600" />
                                                                        <span
                                                                            className="truncate text-green-600">{workflow.success_rate}</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center space-x-2 ml-4">
                                                            <Button
                                                                size="sm"
                                                                onClick={() => handleEditWorkflowNavigate(workflow.id)}
                                                                className="bg-blue-600 hover:bg-blue-700 text-white"
                                                            >
                                                                <Settings className="w-4 h-4 mr-1" />
                                                                Edit
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => openEditDialog(workflow)}
                                                            >
                                                                <Edit className="w-4 h-4 mr-1" />
                                                                Details
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => handleExportWorkflow(workflow)}
                                                                disabled={exportingWorkflowId === workflow.id}
                                                                className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                                                            >
                                                                {exportingWorkflowId === workflow.id ? (
                                                                    <div
                                                                        className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mr-1" />
                                                                ) : (
                                                                    <Download className="w-4 h-4 mr-1" />
                                                                )}
                                                                Export
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => confirmDeleteWorkflow(workflow)}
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

            {/* Delete Workflow Confirmation Dialog */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogContent className="max-w-md">
                    <div className="flex flex-col items-center text-center space-y-6 py-6">
                        <div className="relative">
                            <div
                                className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center animate-pulse">
                                <AlertTriangle className="w-10 h-10 text-red-600 dark:text-red-400" />
                            </div>
                            <div
                                className="absolute inset-0 w-20 h-20 border-2 border-red-300 dark:border-red-700 rounded-full animate-ping opacity-75"></div>
                        </div>

                        <div className="relative">
                            <div
                                className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                                <Workflow className="w-8 h-8 text-gray-600 dark:text-gray-400" />
                            </div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-full h-0.5 bg-red-500 transform rotate-45 animate-pulse"></div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                                Delete Workflow
                            </DialogTitle>
                            <DialogDescription className="text-gray-600 dark:text-gray-400">
                                Are you sure you want to delete <span
                                    className="font-semibold text-gray-900 dark:text-gray-100">"{workflowToDelete?.name}"</span>?
                            </DialogDescription>
                            <p className="text-sm text-gray-500 dark:text-gray-500">
                                This action cannot be undone. All nodes, connections, and configurations in this
                                workflow will be permanently deleted.
                            </p>
                        </div>

                        <div className="flex space-x-3 w-full">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setIsDeleteDialogOpen(false);
                                    setWorkflowToDelete(null);
                                }}
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={deleteWorkflow}
                                disabled={isDeleting}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                            >
                                {isDeleting ? (
                                    <div className="flex items-center space-x-2">
                                        <div
                                            className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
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

            {/* Edit Workflow Details Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent className="w-2xl max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>Edit Workflow Details</DialogTitle>
                        <DialogDescription>
                            Update your workflow's name and description
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(handleEditWorkflow)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Workflow Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Enter workflow name" {...field} />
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
                                                placeholder="Describe what this workflow does"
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
                                        setIsEditDialogOpen(false);
                                        setWorkflowToEdit(null);
                                    }}
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={isEditing}>
                                    {isEditing ? "Updating..." : "Update Workflow"}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default SharedWorkflowManager;
