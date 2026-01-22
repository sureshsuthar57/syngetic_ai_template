import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Sparkles, AlertCircle } from "lucide-react";
import { useWorkflowAPI } from "@/services/workflowService";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface AIWorkflowGeneratorProps {
  agentId: string;
  onWorkflowGenerated?: (data: {
    workflow: {
      nodes: any[];
      connections: any[];
    };
    workflowId?: string;
  }) => void;
  onError?: (error: string) => void;
  onGeneratingChange?: (isGenerating: boolean) => void;
}

const examplePrompts = [
  "Build a workflow that fetches data from an API and stores it in a database",
  "Generate a workflow that sends an email when a trigger event occurs",
  "Build a workflow that translates user messages into multiple languages",
  "Create a workflow that processes user input with LLM and saves the result",
];

const AIWorkflowGenerator: React.FC<AIWorkflowGeneratorProps> = ({
  agentId,
  onWorkflowGenerated,
  onError,
  onGeneratingChange,
}) => {
  const [prompt, setPrompt] = useState("");
  const [workflowName, setWorkflowName] = useState("");
  const [workflowDescription, setWorkflowDescription] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const workflowAPI = useWorkflowAPI();
  const { toast } = useToast();

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a workflow description");
      return;
    }
    console.log(prompt.length,"prompt length-----------");

    if (prompt.length < 10) {
      setError("Please provide a more detailed description (at least 10 characters)");
      return;
    }
    
    if (prompt.length > 1500) {
      setError("Description is too long (maximum 1500 characters)");
      return;
    }

    if (!agentId) {
      setError("Agent ID is required");
      return;
    }

    setIsGenerating(true);
    setError(null);
    onGeneratingChange?.(true);

    try {
      const response = await workflowAPI.generateWorkflowWithAI(
        prompt,
        agentId,
        {
          name: workflowName || "",
          description:
            workflowDescription ||
            ``,
          save: true,
        }
      );

      if (response.status === "success") {
        // Callback to parent component
        if (onWorkflowGenerated) {
          onWorkflowGenerated({
            workflow: response.workflow,
            workflowId: response.workflow_id,
          });
        }

        toast({
          title: "Success",
          description: response.message || "Workflow generated successfully!",
        });

        // Reset form
        setPrompt("");
        setWorkflowName("");
        setWorkflowDescription("");
      } else {
        throw new Error(response.message || "Failed to generate workflow");
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.error ||
        err.message ||
        "Failed to generate workflow. Please try again.";
      setError(errorMessage);
      if (onError) {
        onError(errorMessage);
      }
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
      onGeneratingChange?.(false);
    }
  };

  const handleExampleClick = (example: string) => {
    setPrompt(example);
  };

  return (
    <div className="space-y-6">
          {/* Example Prompts */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Try these examples:</Label>
            <div className="flex flex-wrap gap-2">
              {examplePrompts.map((example, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  onClick={() => handleExampleClick(example)}
                  disabled={isGenerating}
                  className="text-xs"
                >
                  {example.substring(0, 50)}...
                </Button>
              ))}
            </div>
          </div>

          {/* Prompt Input */}
          <div className="space-y-2">
            <Label htmlFor="prompt">
              Describe your workflow <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Create a workflow that receives a WhatsApp message, processes it with LLM, and sends a response"
              rows={4}
              disabled={isGenerating}
              className="resize-none"
              maxLength={1500}
            />
            <div className={cn(
              "text-xs text-right",
              prompt.length > 1500 ? "text-red-500" : "text-muted-foreground"
            )}>
              {prompt.length} / 1500 characters
            </div>
          </div>

          {/* Workflow Name */}
          <div className="space-y-2">
            <Label htmlFor="workflowName">Workflow Name (Optional)</Label>
            <Input
              id="workflowName"
              type="text"
              value={workflowName}
              onChange={(e) => setWorkflowName(e.target.value)}
              placeholder="AI Generated Workflow"
              disabled={isGenerating}
            />
          </div>

          {/* Workflow Description */}
          <div className="space-y-2">
            <Label htmlFor="workflowDescription">
              Description (Optional)
            </Label>
            <Textarea
              id="workflowDescription"
              value={workflowDescription}
              onChange={(e) => setWorkflowDescription(e.target.value)}
              placeholder="Workflow description"
              rows={2}
              disabled={isGenerating}
              className="resize-none"
            />
          </div>

          {/* Error Message */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim() || !agentId}
              className="min-w-[140px]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Workflow
                </>
              )}
            </Button>
          </div>
    </div>
  );
};

export default AIWorkflowGenerator;

