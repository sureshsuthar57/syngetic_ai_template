import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Sparkles, Send, Bot, User } from "lucide-react";
import { useWorkflowAPI } from "@/services/workflowService";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface AIWorkflowChatProps {
  agentId: string;
  onWorkflowGenerated?: (data: {
    workflow: {
      nodes: any[];
      connections: any[];
    };
    workflowId?: string;
  }) => void;
  onError?: (error: string) => void;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  workflow?: {
    nodes: any[];
    connections: any[];
  };
  workflowId?: string;
}

const AIWorkflowChat: React.FC<AIWorkflowChatProps> = ({
  agentId,
  onWorkflowGenerated,
  onError,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi! I can help you create workflows. Describe what you want to automate, and I'll generate it for you.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const workflowAPI = useWorkflowAPI();
  const { toast } = useToast();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isGenerating || !agentId) return;

    const userMessage = input.trim();
    setInput("");

    // Add user message
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsGenerating(true);

    try {
      const response = await workflowAPI.generateWorkflowWithAI(
        userMessage,
        agentId,
        {
          save: true,
        }
      );

      if (response.status === "success") {
        // Add assistant response
        const assistantMessage: ChatMessage = {
          role: "assistant",
          content: `✅ Workflow generated successfully! I've created a workflow with ${response.workflow.nodes.length} nodes and ${response.workflow.connections.length} connections. Would you like to view it?`,
          workflow: response.workflow,
          workflowId: response.workflow_id,
        };

        setMessages((prev) => [...prev, assistantMessage]);

        // Callback to parent
        if (onWorkflowGenerated) {
          onWorkflowGenerated({
            workflow: response.workflow,
            workflowId: response.workflow_id,
          });
        }

        toast({
          title: "Success",
          description: "Workflow generated successfully!",
        });
      } else {
        throw new Error(response.message || "Failed to generate workflow");
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.error ||
        err.message ||
        "Sorry, I encountered an error. Please try again with a different description.";
      
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `❌ ${errorMessage}`,
        },
      ]);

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
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Card className="flex flex-col h-[600px]">
      <CardHeader className="border-b">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-blue-500" />
          <CardTitle>AI Workflow Assistant</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex gap-3",
                  msg.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                {msg.role === "assistant" && (
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[70%] rounded-lg px-4 py-2",
                    msg.role === "user"
                      ? "bg-blue-500 text-white"
                      : "bg-muted text-foreground"
                  )}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                  {msg.workflow && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() =>
                        onWorkflowGenerated?.({
                          workflow: msg.workflow!,
                          workflowId: msg.workflowId,
                        })
                      }
                    >
                      View Workflow
                    </Button>
                  )}
                </div>
                {msg.role === "user" && (
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-500 flex items-center justify-center">
                    <User className="h-4 w-4 text-white" />
                  </div>
                )}
              </div>
            ))}
            {isGenerating && (
              <div className="flex gap-3 justify-start">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                  <Bot className="h-4 w-4 text-white" />
                </div>
                <div className="bg-muted rounded-lg px-4 py-2">
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating workflow...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
        <div className="border-t p-4">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Describe your workflow..."
              disabled={isGenerating || !agentId}
              className="flex-1"
            />
            <Button
              onClick={handleSend}
              disabled={isGenerating || !input.trim() || !agentId}
            >
              {isGenerating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AIWorkflowChat;

