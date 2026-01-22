import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2,
  AlertCircle,
  RefreshCw,
  Send,
  Bot,
  User,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  Settings,
} from "lucide-react";
import {
  useWorkflowAIChatAPI,
  WorkflowAIChatMessage,
  WorkflowAIChatChecklistItem,
  WorkflowAIChatConfigurationWarning,
} from "@/services/workflowAIChatService";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface WorkflowAIChatProps {
  workflowId: string;
  agentId: string;
  onWorkflowUpdate?: (workflow: {
    nodes: any[];
    connections: any[];
    workflow_name?: string;
    workflow_description?: string;
  }) => void;
  onNodeClick?: (nodeId: string) => void;
}

const WorkflowAIChat: React.FC<WorkflowAIChatProps> = ({
  workflowId,
  agentId,
  onWorkflowUpdate,
  onNodeClick,
}) => {
  const [messages, setMessages] = useState<WorkflowAIChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const workflowAIChatAPI = useWorkflowAIChatAPI();

  // Load conversation history on mount
  useEffect(() => {
    if (workflowId && agentId) {
      loadHistory();
    } else {
      setIsLoadingHistory(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflowId, agentId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadHistory = async () => {
    if (!workflowId || !agentId) return;

    try {
      setIsLoadingHistory(true);
      setError(null);
      const data = await workflowAIChatAPI.getHistory(
        workflowId,
        agentId,
        conversationId
      );

      if (data.conversation && data.messages) {
        setConversationId(data.conversation.conversation_id);
        setMessages(data.messages);
      }
    } catch (err: any) {
      console.error("Error loading history:", err);
      // Don't show error for 404 - just means no conversation yet
      if (err.response?.status !== 404) {
        const errorMessage =
          err.response?.data?.error ||
          err.message ||
          "Failed to load conversation history";
        setError(errorMessage);
      }
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();

    if (!inputValue.trim() || isLoading || !workflowId || !agentId) return;

    const userMessage: WorkflowAIChatMessage = {
      role: "user",
      content: inputValue.trim(),
      created_at: Math.floor(Date.now() / 1000),
    };

    // Optimistically add user message
    setMessages((prev) => [...prev, userMessage]);
    const currentInput = inputValue.trim();
    setInputValue("");
    setIsLoading(true);
    setError(null);

    try {
      const response = await workflowAIChatAPI.sendMessage(
        workflowId,
        agentId,
        currentInput,
        conversationId
      );

      // Update conversation ID if this is first message
      if (!conversationId && response.conversation_id) {
        setConversationId(response.conversation_id);
      }

      // Add assistant response with all metadata
      const assistantMessage: WorkflowAIChatMessage & {
        checklist?: WorkflowAIChatChecklistItem[];
        summary?: string;
        whats_changed?: string[];
        changes?: any;
        configuration_warnings?: WorkflowAIChatConfigurationWarning[];
        setup_instructions?: string[];
      } = {
        role: "assistant",
        content: response.message,
        created_at: Math.floor(Date.now() / 1000),
        ...(response.checklist && { checklist: response.checklist }),
        ...(response.summary && { summary: response.summary }),
        ...(response.whats_changed && { whats_changed: response.whats_changed }),
        ...(response.changes && { changes: response.changes }),
        ...(response.configuration_warnings && {
          configuration_warnings: response.configuration_warnings,
        }),
        ...(response.setup_instructions && {
          setup_instructions: response.setup_instructions,
        }),
      };

      setMessages((prev) => [...prev, assistantMessage as any]);

      // Notify parent component about workflow update
      if (response.workflow && onWorkflowUpdate) {
        onWorkflowUpdate(response.workflow);
      }

      // Show success toast if workflow was updated
      if (response.workflow) {
        toast.success("Workflow updated successfully!");
      }
    } catch (err: any) {
      const errorMessage =
        err.response?.data?.error ||
        err.message ||
        "Failed to send message. Please try again.";
      setError(errorMessage);
      // Remove optimistic user message on error
      setMessages((prev) => prev.slice(0, -1));
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (timestamp?: number) => {
    if (!timestamp) return "";
    const date = new Date(timestamp * 1000);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Convert markdown table to HTML
  const markdownTableToHtml = (markdown: string): string => {
    const lines = markdown.split("\n").filter((line) => line.trim());
    if (lines.length < 2) return markdown;

    // Check if it's a markdown table (has | separators)
    const firstLine = lines[0].trim();
    if (!firstLine.startsWith("|") || !firstLine.endsWith("|")) {
      return markdown;
    }

    // Find separator line (contains ---)
    const separatorIndex = lines.findIndex((line) =>
      /^\|[\s\-:]+\|$/.test(line.trim())
    );
    if (separatorIndex === -1) return markdown;

    const headerRow = firstLine
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
    const dataRows = lines.slice(separatorIndex + 1);

    let html = '<table border="1">\n';
    html += "  <tr>\n";
    headerRow.forEach((cell) => {
      html += `    <th>${cell}</th>\n`;
    });
    html += "  </tr>\n";

    dataRows.forEach((row) => {
      const cells = row
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim());
      html += "  <tr>\n";
      cells.forEach((cell) => {
        html += `    <td>${cell}</td>\n`;
      });
      html += "  </tr>\n";
    });

    html += "</table>";
    return html;
  };

  // Helper function to render formatted text (bold, lists, line breaks, tables)
  const renderFormattedText = (text: string): React.ReactNode => {
    if (!text) return null;

    // Check for HTML content
    const htmlTableRegex = /<table[^>]*>[\s\S]*?<\/table>/gi;
    const hasHtmlTable = htmlTableRegex.test(text);

    // Check for markdown tables
    const markdownTableRegex = /\|[\s\S]*?\|\n\|[\s\-:]+\|\n\|[\s\S]*?\|\n/g;
    const hasMarkdownTable = markdownTableRegex.test(text);

    if (hasHtmlTable || hasMarkdownTable) {
      // Extract HTML tables and render them
      const parts: React.ReactNode[] = [];
      let lastIndex = 0;
      let match;

      // Process HTML tables first
      while ((match = htmlTableRegex.exec(text)) !== null) {
        // Add text before table
        if (match.index > lastIndex) {
          const textBefore = text.slice(lastIndex, match.index);
          if (textBefore.trim()) {
            parts.push(
              <div key={`text-${match.index}`} className="mb-2">
                {renderPlainText(textBefore)}
              </div>
            );
          }
        }

        // Add HTML table with proper styling
        parts.push(
          <div
            key={`table-${match.index}`}
            className="html-content my-2"
            dangerouslySetInnerHTML={{ __html: match[0] }}
          />
        );

        lastIndex = match.index + match[0].length;
      }

      // Process markdown tables if no HTML tables found
      if (!hasHtmlTable && hasMarkdownTable) {
        const markdownMatch = markdownTableRegex.exec(text);
        if (markdownMatch) {
          const htmlTable = markdownTableToHtml(markdownMatch[0]);
          const beforeText = text.slice(0, markdownMatch.index);
          const afterText = text.slice(
            markdownMatch.index + markdownMatch[0].length
          );

          if (beforeText.trim()) {
            parts.push(
              <div key="text-before">{renderPlainText(beforeText)}</div>
            );
          }
          parts.push(
            <div
              key="table-markdown"
              className="html-content my-2"
              dangerouslySetInnerHTML={{ __html: htmlTable }}
            />
          );
          if (afterText.trim()) {
            parts.push(
              <div key="text-after">{renderPlainText(afterText)}</div>
            );
          }
        }
      } else if (lastIndex < text.length) {
        // Add remaining text after HTML tables
        const remainingText = text.slice(lastIndex);
        if (remainingText.trim()) {
          parts.push(
            <div key="text-final">{renderPlainText(remainingText)}</div>
          );
        }
      }

      return parts.length > 0 ? <>{parts}</> : renderPlainText(text);
    }

    return renderPlainText(text);
  };

  // Render plain text with formatting (bold, lists, line breaks)
  const renderPlainText = (text: string): React.ReactNode => {
    const lines = text.split(/\r?\n/);
    const blocks: React.ReactNode[] = [];
    let currentListItems: React.ReactNode[] = [];
    let currentListType: "ordered" | "unordered" | null = null;

    const flushList = () => {
      if (!currentListItems.length || !currentListType) return;
      const key = `list-${blocks.length}`;
      if (currentListType === "ordered") {
        blocks.push(
          <ol key={key} className="list-decimal list-inside space-y-1 ml-2">
            {currentListItems}
          </ol>
        );
      } else {
        blocks.push(
          <ul key={key} className="list-disc list-inside space-y-1 ml-2">
            {currentListItems}
          </ul>
        );
      }
      currentListItems = [];
      currentListType = null;
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      // Empty line
      if (!trimmed) {
        flushList();
        blocks.push(<br key={`br-${index}`} />);
        return;
      }

      // Numbered list (1. 2. etc.)
      const numberedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
      if (numberedMatch) {
        if (!currentListType || currentListType !== "ordered") {
          flushList();
          currentListType = "ordered";
        }
        currentListItems.push(
          <li key={`li-${index}`}>{processBoldText(numberedMatch[2])}</li>
        );
        return;
      }

      // Bullet list (- or *)
      const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/);
      if (bulletMatch) {
        if (!currentListType || currentListType !== "unordered") {
          flushList();
          currentListType = "unordered";
        }
        currentListItems.push(
          <li key={`li-${index}`}>{processBoldText(bulletMatch[1])}</li>
        );
        return;
      }

      // Regular paragraph
      flushList();
      blocks.push(
        <div key={`p-${index}`} className="mb-1">
          {processBoldText(trimmed)}
        </div>
      );
    });

    flushList();
    return blocks.length > 0 ? <>{blocks}</> : <>{text}</>;
  };

  // Process bold text (**text**)
  const processBoldText = (text: string): React.ReactNode => {
    const boldRegex = /\*\*(.*?)\*\*/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;
    let keyIndex = 0;

    while ((match = boldRegex.exec(text)) !== null) {
      // Add text before bold
      if (match.index > lastIndex) {
        parts.push(
          <span key={`text-${keyIndex++}`}>
            {text.slice(lastIndex, match.index)}
          </span>
        );
      }
      // Add bold text
      parts.push(
        <strong key={`bold-${keyIndex++}`} className="font-semibold">
          {match[1]}
        </strong>
      );
      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(
        <span key={`text-${keyIndex++}`}>{text.slice(lastIndex)}</span>
      );
    }

    return parts.length > 0 ? <>{parts}</> : <>{text}</>;
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Chat Messages */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div className="p-4">
            {isLoadingHistory ? (
              <div className="flex items-center justify-center h-full min-h-[200px]">
                <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full min-h-[200px] text-center">
                <MessageSquare className="w-12 h-12 mb-4 opacity-50 text-slate-400" />
                <p className="text-sm mb-2 text-slate-400">
                  Start a conversation to generate or modify your workflow!
                </p>
                <p className="text-xs text-slate-500">
                  Try: "Create a workflow that sends WhatsApp messages"
                </p>
              </div>
            ) : (
              <div className="space-y-4">
            {messages.map((msg, index) => {
              const messageWithExtras = msg as WorkflowAIChatMessage & {
                checklist?: WorkflowAIChatChecklistItem[];
                summary?: string;
                whats_changed?: string[];
                changes?: any;
                configuration_warnings?: WorkflowAIChatConfigurationWarning[];
                setup_instructions?: string[];
              };
              
              return (
                <div
                  key={index}
                  className={cn(
                    "flex gap-3",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  {msg.role === "assistant" && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <div
                    className={cn(
                      "max-w-[80%] rounded-lg px-4 py-2",
                      msg.role === "user"
                        ? "bg-blue-600 text-white"
                        : "bg-slate-800 text-slate-100"
                    )}
                  >
                    <div className="text-sm font-medium mb-1 opacity-80">
                      {msg.role === "user" ? "You" : "AI Assistant"}
                    </div>
                    <div className="text-sm break-words">
                      {renderFormattedText(msg.content)}
                    </div>
                    
                    {/* Display checklist if available */}
                    {messageWithExtras.checklist && messageWithExtras.checklist.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-700">
                        <div className="space-y-2">
                          {messageWithExtras.checklist.map((item, idx) => (
                            <div
                              key={idx}
                              className={cn(
                                "flex items-center gap-2 text-xs",
                                item.completed
                                  ? "text-green-400"
                                  : "text-slate-400"
                              )}
                            >
                              <CheckCircle2
                                className={cn(
                                  "w-4 h-4 flex-shrink-0",
                                  item.completed
                                    ? "text-green-400"
                                    : "text-slate-500"
                                )}
                              />
                              <span>{item.item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Display summary if available */}
                    {messageWithExtras.summary && (
                      <div className="mt-2 pt-2 border-t border-slate-700">
                        <div className="text-xs text-slate-400 italic">
                          {messageWithExtras.summary}
                        </div>
                      </div>
                    )}

                    {/* Display what's changed if available */}
                    {messageWithExtras.whats_changed &&
                      messageWithExtras.whats_changed.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-700">
                          <h4 className="text-xs font-semibold mb-2 text-slate-300">
                            What's changed
                          </h4>
                          <ul className="space-y-1">
                            {messageWithExtras.whats_changed.map((change, idx) => (
                              <li
                                key={idx}
                                className="text-xs text-slate-400 flex items-start gap-2"
                              >
                                <span className="text-blue-400 mt-0.5">•</span>
                                <span>{change}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {/* Display configuration warnings if available */}
                    {messageWithExtras.configuration_warnings &&
                      messageWithExtras.configuration_warnings.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-700">
                          <h4 className="text-xs font-semibold mb-2 text-orange-400">
                            Complete these steps before executing your workflow:
                          </h4>
                          <div className="space-y-2">
                            {messageWithExtras.configuration_warnings.map(
                              (warning, idx) => (
                                <div
                                  key={idx}
                                  className="bg-red-900/20 border border-red-800/30 rounded-md p-2"
                                >
                                  <div className="flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
                                    <span className="text-xs text-red-300 flex-1">
                                      {warning.message}
                                    </span>
                                    {onNodeClick && (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onNodeClick(warning.node_id)}
                                        className="h-6 px-2 text-xs text-red-300 hover:text-red-200 hover:bg-red-900/30"
                                      >
                                        <Settings className="w-3 h-3 mr-1" />
                                        Configure
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                    {/* Display setup instructions if available */}
                    {messageWithExtras.setup_instructions &&
                      messageWithExtras.setup_instructions.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-700">
                          <h4 className="text-xs font-semibold mb-2 text-slate-300">
                            How to Setup
                          </h4>
                          <ol className="space-y-1 list-decimal list-inside">
                            {messageWithExtras.setup_instructions.map(
                              (instruction, idx) => (
                                <li
                                  key={idx}
                                  className="text-xs text-slate-400"
                                >
                                  {instruction}
                                </li>
                              )
                            )}
                          </ol>
                        </div>
                      )}
                    
                    {msg.created_at && (
                      <div className="text-xs mt-1 opacity-60">
                        {formatTime(msg.created_at)}
                      </div>
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && messages.length > 0 && (
              <div className="flex gap-3 justify-start">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-slate-800 rounded-lg px-4 py-2">
                  <div className="text-sm font-medium mb-1 opacity-80">
                    AI Assistant
                  </div>
                  <div className="text-sm text-slate-400 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Thinking...
                  </div>
                </div>
              </div>
            )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Error Message */}
      {error && (
        <div className="px-4 py-2 border-t border-slate-700 flex-shrink-0">
          <Alert variant="destructive" className="bg-red-900/20 border-red-800">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">{error}</AlertDescription>
          </Alert>
        </div>
      )}

      {/* Chat Input */}
      <form
        onSubmit={handleSend}
        className="p-4 border-t border-slate-700 flex flex-col gap-2 flex-shrink-0"
      >
        <div className="flex gap-2">
          <Textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Ask AI to generate or modify your workflow..."
            disabled={isLoading || !workflowId || !agentId}
            className="flex-1 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 focus:border-blue-500 resize-none min-h-[60px] max-h-[200px]"
            rows={3}
          />
          <Button
            type="submit"
            disabled={isLoading || !inputValue.trim() || !workflowId || !agentId}
            className="bg-blue-600 hover:bg-blue-700 text-white self-end"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default WorkflowAIChat;

