import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertTriangle,
  Bot,
  MessageSquare,
  Mic,
  MicOff,
  MoreHorizontal,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import MessageContent from "./MessageContent";
import {
  ApiConversation,
  ApiConversationWithMessages,
  ApiMessage,
  ChatResponse,
  ConversationListItem,
  SendMessageRequest,
} from "@/services/chatService";
import WorkflowLogsButton from "./WorkflowLogsButton";
import { useApiService } from "@/services/useApiService";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useVoiceRecorder } from "@/utils/hooks/useVoiceRecorder";
import {
  getCynthetixLogoByTheme,
  getFinalytixLogoByTheme,
  shouldShowFinalytixLogo,
} from "@/utils/logoUtils";
import { allowedExtensions } from "@/utils/common";

interface ChatInterfaceProps {
  agentId: string;
  conversationId?: string;
}

const ChatInterface = ({ agentId, conversationId }: ChatInterfaceProps) => {
  const [conversations, setConversations] = useState<ConversationListItem[]>(
    []
  );
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [messages, setMessages] = useState<ApiMessage[]>([]);
  const [conversationDetails, setConversationDetails] =
    useState<ApiConversationWithMessages | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [lastResponseId, setLastResponseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [textareaHeight, setTextareaHeight] = useState(40);
  const [apiError, setApiError] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const { get, post, delete: deleteRequest } = useApiService();
  // Integrate Voice Interface

  const { theme, setTheme } = useTheme();

  const isLight = theme === "light";

  // 🔹 attached files state
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);

  // 🔹 file input ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const suppressTranscriptRef = useRef(false);

  const {
    isRecording,
    isAudioSupported,
    recordingDuration,
    stopRecording,
    cancelRecording: handleCancelRecording,
    toggleRecording: handleToggleRecording,
  } = useVoiceRecorder({
    canRecord: !!selectedConversation,
    isThinking,
    loadingMessages,
    onTranscriptChange: (txt: string) => {
      if (suppressTranscriptRef.current) return;
      setNewMessage(txt);
    },
  });

  // Manual scroll to bottom function
  const scrollToBottom = useCallback(() => {
    if (messagesContainerRef.current) {
      // Use multiple timeouts to ensure DOM is fully updated
      setTimeout(() => {
        const el = messagesContainerRef.current;
        if (el) {
          // Try smooth scroll first
          el.scrollTo({
            top: el.scrollHeight,
            behavior: "smooth",
          });

          // Additional scroll attempts to ensure it works
          setTimeout(() => {
            el.scrollTop = el.scrollHeight;
          }, 100);

          setTimeout(() => {
            el.scrollTop = el.scrollHeight;
          }, 300);
        }
      }, 150);
    }
  }, []);

  // Auto-resize textarea based on content
  const adjustTextareaHeight = useCallback(() => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      // Reset height to auto to get the correct scrollHeight
      textarea.style.height = "auto";
      // Calculate new height (min 24px, max 200px)
      const newHeight = Math.min(Math.max(textarea.scrollHeight, 24), 200);
      textarea.style.height = `${newHeight}px`;
      setTextareaHeight(newHeight);
    }
  }, []);

  // Handle textarea input
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewMessage(e.target.value);
    if (textareaRef.current) {
      const lineHeight = 24; // your min row height (px)
      const totalHeight = textareaRef.current.scrollHeight;

      const lineCount = Math.round(totalHeight / lineHeight);

      if (lineCount > 1) {
        console.log("true", "Please Log");
      } else {
        console.log("false", "Please Log");
      }
    }
  };

  // Handle Enter key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // File attachment

  // 🔹 File button click → trigger hidden input
  const handleAttachmentButtonClick = () => {
    if (!selectedConversation) {
      toast.error("Please select a conversation first");
      return;
    }
    fileInputRef.current?.click();
  };

  // 🔹 When user selects files
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const newFiles = Array.from(files);
    const validFiles: File[] = [];
    const invalidFiles: string[] = [];
    newFiles.forEach((file) => {
      const ext = file.name.split(".").pop()?.toLowerCase();
      if (ext && allowedExtensions?.includes(ext)) {
        validFiles.push(file);
      } else {
        invalidFiles.push(file.name);
      }
    });
    if (invalidFiles.length > 0) {
      toast.error(
        `❌ Unsupported file(s): ${invalidFiles.join(
          ", "
        )}\nAllowed: ${allowedExtensions.join(", ")}`
      );
    }
    if (validFiles.length > 0) {
      setAttachedFiles((prev) => [...prev, ...validFiles]);
    }
    e.target.value = "";
  };

  // 🔹 Remove a single attachment chip
  const handleRemoveAttachment = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Fetch conversations
  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      const response = await get<any[]>(`/conversations/${agentId}`);
      // Map API response to ConversationListItem interface
      const mappedConversations: ConversationListItem[] = Array.isArray(
        response.data
      )
        ? response.data.map((conv: any) => ({
            id: conv.conversation_id || conv.id,
            title: conv.summary || conv.title || "Untitled Conversation",
            lastMessage: conv.last_message || "",
            timestamp: conv.created_at
              ? new Date(conv.created_at * 1000).toISOString()
              : new Date().toISOString(),
            unread: conv.unread || 0,
          }))
        : [];

      setConversations(mappedConversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      setApiError(true);
      setConversations([]); // Ensure conversations is always an array
    } finally {
      setLoading(false);
    }
  }, [agentId, get]);

  // Fetch conversation details and messages
  const fetchConversationDetails = useCallback(
    async (conversationId: string) => {
      try {
        setLoadingMessages(true);
        const response = await get<ApiConversationWithMessages>(
          `/conversation/${conversationId}`
        );

        // Handle null or undefined response data
        if (!response.data) {
          setConversationDetails(null);
          setMessages([]);
          return;
        }

        setConversationDetails(response.data);

        // Map API messages to ApiMessage interface
        const mappedMessages: ApiMessage[] = (response.data.messages || []).map(
          (msg: any) => ({
            id: msg.id,
            content: msg.content || "",
            role: msg.role,
            conversation_id: msg.conversation_id,
            created_at: msg._ts,
            response_id: msg.response_id,
            type: msg.type || "message",
            metadata: msg.metadata || [],
            tts_summary: msg.tts_summary || "",
            timestamp: msg._ts, // Add timestamp field for display
            files: msg.files || [], // Preserve files array from API response
          })
        );

        setMessages(mappedMessages);
      } catch (error) {
        console.error("Error fetching conversation details:", error);
        toast.error("Failed to load conversation");
        // Set empty state on error
        setConversationDetails(null);
        setMessages([]);
      } finally {
        setLoadingMessages(false);
      }
    },
    [get, toast]
  );

  // Select conversation
  const handleConversationSelect = async (
    conversation: ConversationListItem
  ) => {
    suppressTranscriptRef.current = true;
    await stopRecording();
    setNewMessage("");
    setSelectedConversation(conversation);
    await fetchConversationDetails(conversation.id);

    // re-enable transcripts after a short delay to be safe
    setTimeout(() => {
      suppressTranscriptRef.current = false;
    }, 250);
  };

  // Send message
  const handleSendMessage = async () => {
    if ((!newMessage.trim() && attachedFiles.length === 0) || !selectedConversation) return;

    const messageText = newMessage.trim();
    const files = attachedFiles;
    setNewMessage("");
    adjustTextareaHeight();
    stopRecording();

    // Format content with attachments for local display
    const { formatAttachmentsForContent } = await import("@/utils/common");
    const contentWithAttachments = await formatAttachmentsForContent(
      files,
      messageText
    );

    // Create files array with object URLs for local files (so they can be downloaded)
    // This ensures files are downloadable even before API response
    const localFiles = files.map((file) => {
      const objectUrl = URL.createObjectURL(file);
      return {
        filename: file.name,
        name: file.name,
        type: file.type,
        size: file.size,
        path: objectUrl, // Use object URL for local files
        extension: file.name.split('.').pop() || '',
        uploaded_at: new Date().toISOString(),
        _isLocalFile: true, // Flag to identify local files for cleanup
      };
    });

    // Add user message to UI immediately
    const userMessage: ApiMessage = {
      id: `temp-${Date.now()}`,
      conversation_id: selectedConversation.id,
      role: "user",
      content: contentWithAttachments,
      timestamp: Date.now() / 1000,
      metadata: {},
      files: localFiles, // Include files array for local files
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsThinking(true);
    setAttachedFiles([]);

    // Scroll to bottom after adding user message
    setTimeout(() => scrollToBottom(), 300);
    try {
      const messageData: SendMessageRequest = {
        conversation_id: selectedConversation.id,
        body: {
          previous_response_id: lastResponseId,
          input: [{ role: "user", content: messageText }],
        },
      };
      const formData: any = new FormData();
      formData.append("conversation_id", messageData.conversation_id);
      formData.append("body", JSON.stringify(messageData.body));
      files?.forEach((file) => {
        formData.append("attachments", file);
      });

      const response = await post<ChatResponse>(
        `/agent/${agentId}/chat`,
        formData
      );

      // const response = await post<ChatResponse>(
      //   `/agent/${agentId}/chat`,
      //   messageData
      // );
      const responseData = response.data;

      if (responseData.response_id) {
        setLastResponseId(responseData.response_id);
      }

      if (responseData.responses && responseData.responses.length > 0) {
        setMessages((prev) => {
          return [...prev, ...responseData.responses];
        });
        // Scroll to bottom after adding AI response
        setTimeout(() => scrollToBottom(), 300);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Failed to send message");
    } finally {
      setIsThinking(false);
      // Final scroll to bottom when thinking stops
      setTimeout(() => scrollToBottom(), 300);
    }
  };

  // Delete conversation
  const handleDeleteConversation = async () => {
    if (!selectedConversation) return;

    try {
      setLoading(true);
      await deleteRequest(`/conversation/${selectedConversation.id}`);

      await fetchConversations();
      setSelectedConversation(null);
      setMessages([]);
      setConversationDetails(null);
      toast.success("Conversation deleted successfully");
      setIsDeleteDialogOpen(false);
    } catch (error) {
      console.error("Error deleting conversation:", error);
      toast.error("Failed to delete conversation");
    } finally {
      setLoading(false);
    }
  };

  const confirmDeleteConversation = () => {
    setIsDeleteDialogOpen(true);
  };

  // Create a new conversation
  const handleCreateNewChat = async () => {
    try {
      const response: any = await post<ApiConversation>(
        `/conversation/${agentId}`,
        {}
      );
      const data = response.data;
      if (!data) {
        toast.error("Failed to create conversation");
        return;
      }
      await stopRecording();
      await setNewMessage("");
      const newConversation: any = {
        id: data.conversation_id || data.id,
        title:
          data.summary ||
          data.title ||
          `Conversation ${(data.conversation_id || data.id || "").slice(-8)}`,
        lastMessage: "Click to view messages",
        timestamp: data.created_at
          ? new Date(data.created_at * 1000).toISOString()
          : new Date().toISOString(),
        unread: 0,
      };
      // 👉 Add at the END of the list
      setConversations((prev) => [...prev, newConversation]);
      // 👉 Make it active
      setSelectedConversation(newConversation);
      setMessages([]);
      setConversationDetails(null);
      setLastResponseId(null);

      toast.success("New conversation created");
    } catch (error) {
      console.error("Error creating conversation:", error);
      toast.error("Failed to create conversation");
    }
  };

  // Load conversations on mount
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Auto-select conversation if conversationId is provided
  useEffect(() => {
    if (conversationId && conversations.length > 0) {
      const targetConversation = conversations.find(
        (conv) => conv.id === conversationId
      );
      if (targetConversation) {
        handleConversationSelect(targetConversation);
      }
    }
  }, [conversationId, conversations]);

  // Auto-scroll to the bottom when messages change
  useEffect(() => {
    if (messagesContainerRef.current) {
      // Use multiple timeouts to ensure DOM is fully updated
      const timeoutId = setTimeout(() => {
        const el = messagesContainerRef.current;
        if (el) {
          // Try smooth scroll first
          el.scrollTo({
            top: el.scrollHeight,
            behavior: "smooth",
          });

          // Multiple scroll attempts to ensure it works
          setTimeout(() => {
            el.scrollTop = el.scrollHeight;
          }, 100);

          setTimeout(() => {
            el.scrollTop = el.scrollHeight;
          }, 300);

          setTimeout(() => {
            el.scrollTop = el.scrollHeight;
          }, 500);
        }
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [messages, loadingMessages, selectedConversation, isThinking]);

  // Auto-adjust textarea height when content or attachments change
  useEffect(() => {
    adjustTextareaHeight();
  }, [newMessage, attachedFiles, adjustTextareaHeight]);

  // Format message timestamp
  const formatMessageTime = (timestamp: number | string) => {
    if (typeof timestamp === "number") {
      return new Date(timestamp * 1000).toLocaleTimeString();
    }
    return timestamp;
  };

  // If API error, show error state
  if (apiError) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-xl font-semibold">Unable to Load Chat</h2>
          <p className="text-muted-foreground">
            There was an error loading the conversation. Please try again later.
          </p>
          <Button
            onClick={() => (window.location.href = "/")}
            variant="outline"
          >
            Go to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 h-[calc(100vh-170px)] overflow-hidden">
      {/* Conversations List */}
      <Card className="lg:col-span-3  shadow-card h-full overflow-y-hidden">
        <CardHeader className="pb-3 h-auto border-b">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Conversations</CardTitle>
            <Button
              size="sm"
              onClick={handleCreateNewChat}
              className="bg-gradient-primary hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0 h-full overflow-y-hidden">
          <ScrollArea className="h-full scrollbar-modern">
            <div className="space-y-1 p-3 pb-16">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : Array.isArray(conversations) && conversations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No conversations yet</p>
                </div>
              ) : (
                (Array.isArray(conversations) ? conversations : []).map(
                  (conversation, index) => (
                    <div
                      key={conversation.id}
                      onClick={() => handleConversationSelect(conversation)}
                      className={`p-3 rounded-lg cursor-pointer transition-all duration-200 animate-fade-in hover-scale ${
                        selectedConversation?.id === conversation.id
                          ? "bg-primary/10 border-l-2 border-l-primary"
                          : "hover:bg-secondary/50"
                      } ${index === conversations.length - 1 ? "mb-6" : ""}`}
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-medium text-sm truncate flex-1">
                          {conversation.title}
                        </h3>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                            >
                              <MoreHorizontal className="w-3 h-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                confirmDeleteConversation();
                                setSelectedConversation(conversation);
                              }}
                              className="text-red-600 focus:text-red-600"
                            >
                              <Trash2 className="w-3 h-3 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(conversation.timestamp).toLocaleDateString()}
                      </p>
                    </div>
                  )
                )
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Chat Messages */}
      <Card className="lg:col-span-9 shadow-card h-full overflow-y-hidden">
        <CardContent className="p-0 h-full flex flex-col">
          {selectedConversation ? (
            <>
              {/* Messages Area */}
              <div
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto px-4 py-4 pr-2 scrollbar-modern overflow-x-hidden"
              >
                <div className="space-y-4">
                  {loadingMessages ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">
                        No messages in this conversation
                      </p>
                    </div>
                  ) : (
                    messages.map((message, index) => {
                      const isUserMessage = message.role === "user";
                      return (
                        <div
                          key={message.id}
                          className={`flex w-full ${
                            isUserMessage ? "justify-end" : "justify-start"
                          } animate-fade-in chat-message-spacing`}
                          style={{ animationDelay: `${index * 0.1}s` }}
                        >
                          <div
                            className={`flex items-start space-x-2 ${
                              isUserMessage
                                ? "flex-row-reverse space-x-reverse user-message-wrapper"
                                : ""
                            }`}
                          >
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarFallback
                                className={
                                  isUserMessage
                                    ? "bg-secondary"
                                    : "bg-gradient-primary text-primary-foreground"
                                }
                              >
                                {isUserMessage ? (
                                  "U"
                                ) : (
                                  <Bot className="w-4 h-4" />
                                )}
                              </AvatarFallback>
                            </Avatar>
                            <div
                              className={`rounded-lg px-3 py-1 chat-message-container group relative ${
                                isUserMessage
                                  ? "bg-primary text-primary-foreground user-message-container"
                                  : "bg-secondary ai-message-container"
                              }`}
                            >
                              <MessageContent
                                message={message}
                                isExternal={false}
                                selectedConversation={selectedConversation}
                                isUserMessage={isUserMessage}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  {isThinking && (
                    <div className="flex space-x-2 max-w-[80%] animate-fade-in">
                      <Avatar className="w-8 h-8 flex-shrink-0">
                        <AvatarFallback className="bg-gradient-primary text-primary-foreground">
                          <Bot className="w-4 h-4" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="rounded-2xl w-[50%] px-4 py-3 bg-secondary text-secondary-foreground">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-2">
                            <div className="flex space-x-1">
                              <div
                                className="w-2 h-2 bg-primary rounded-full animate-bounce"
                                style={{ animationDelay: "0ms" }}
                              ></div>
                              <div
                                className="w-2 h-2 bg-primary rounded-full animate-bounce"
                                style={{ animationDelay: "150ms" }}
                              ></div>
                              <div
                                className="w-2 h-2 bg-primary rounded-full animate-bounce"
                                style={{ animationDelay: "300ms" }}
                              ></div>
                            </div>
                            <span className="text-sm text-muted-foreground font-medium">
                              Agent is typing
                            </span>
                          </div>
                        </div>
                        <div className="mt-3">
                          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-blue-500 via-purple-500 to-blue-600 h-1.5 rounded-full animate-progress shadow-sm"
                              style={{ width: "0%" }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Message Input */}
              <div className="px-2 z-50 pb-3">
                {isRecording && (
                  <div
                    className={cn(
                      "mt-2 flex items-center justify-between px-3 py-2 rounded-lg border mb-2",
                      isLight
                        ? "bg-red-50 border-red-200"
                        : "bg-red-950/40 border-red-700"
                    )}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative flex items-center justify-center w-8 h-8">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-30 animate-ping" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                      </div>
                      <div className="flex flex-col">
                        <span
                          className={cn(
                            "text-xs font-medium",
                            isLight ? "text-red-600" : "text-red-300"
                          )}
                        >
                          Listening…
                        </span>
                        <span
                          className={cn(
                            "text-xs",
                            isLight ? "text-red-500" : "text-red-400"
                          )}
                        >
                          {String(Math.floor(recordingDuration / 60)).padStart(
                            2,
                            "0"
                          )}
                          :{String(recordingDuration % 60).padStart(2, "0")}
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={handleCancelRecording}
                      className={cn(
                        isLight
                          ? "text-red-600 hover:bg-red-100"
                          : "text-red-300 hover:bg-red-900/40"
                      )}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                )}
                <div className="rounded-2xl border bg-background/80 dark:bg-slate-900/80 shadow-sm flex flex-col overflow-hidden">
                  {/* Attachments at the top (when files are attached) */}
                  {attachedFiles.length > 0 && (
                    <div className="flex gap-3 p-3 border-b border-border overflow-x-auto">
                      {attachedFiles?.map((file, index) => {
                        const isImage =
                          file.type.startsWith("image/") ||
                          [".jpg", ".jpeg", ".png", ".gif"].some((ext) =>
                            file.name.toLowerCase().endsWith(ext)
                          );
                        return (
                          <div
                            key={index}
                            className="relative w-24 h-24 rounded-xl bg-muted flex-shrink-0 overflow-hidden"
                          >
                            {isImage ? (
                              <img
                                src={URL.createObjectURL(file)}
                                alt={file.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center px-2 text-[10px] text-center">
                                <span className="font-medium line-clamp-3">
                                  {file.name}
                                </span>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={() => handleRemoveAttachment(index)}
                              className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 hover:bg-black"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {/* Input area with icons on sides and textarea in middle */}
                  <div className="flex items-end gap-2 px-3 py-2">
                    {/* Left: File attachment button */}
                    <div className="flex-shrink-0">
                      <Button
                        type="button"
                        size="icon"
                        onClick={handleAttachmentButtonClick}
                        disabled={
                          isThinking || loadingMessages || !selectedConversation
                        }
                        className={cn(
                          "rounded-full h-9 w-9 disabled:opacity-50 disabled:cursor-not-allowed",
                          isLight
                            ? "bg-gray-200 text-gray-600 hover:bg-gray-300 border border-gray-300"
                            : "bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700"
                        )}
                        title={
                          !selectedConversation
                            ? "Select a conversation first"
                            : "Attach files"
                        }
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                      {/* hidden file input */}
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        accept=".pdf,.jpg,.jpeg,.png,.gif,.doc,.docx,.xls,.xlsx,.csv"
                        onChange={handleFileChange}
                      />
                    </div>
                    {/* Middle: Textarea */}
                    <div className="flex-1 min-w-0">
                      <Textarea
                        ref={textareaRef}
                        value={newMessage}
                        onChange={handleTextareaChange}
                        onKeyPress={handleKeyPress}
                        placeholder="Ask anything"
                        rows={1}
                        className={cn(
                          `
                             no-ring-offset
                             w-full 
                             border-none 
                             bg-transparent 
                             shadow-none 
                             !focus:border-0 
                             !focus:outline-none 
                             !focus-visible:outline-none 
                             focus-visible:ring-0 
                             focus:ring-0 
                             resize-none 
                             overflow-y-auto 
                             scrollbar-modern 
                             p-0 
                             text-base
                             pb-1
                             min-h-[24px]
                             max-h-[200px]
                           `,
                          isLight
                            ? "text-gray-700 placeholder:text-gray-400"
                            : "text-white placeholder:text-slate-400"
                        )}
                        style={{ height: "auto", minHeight: "24px" }}
                      />
                    </div>
                    {/* Right: Voice and Send buttons */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        type="button"
                        size="icon"
                        onClick={handleToggleRecording}
                        disabled={
                          !isAudioSupported || isThinking || loadingMessages
                        }
                        className={cn(
                          "rounded-full h-9 w-9 disabled:opacity-50 disabled:cursor-not-allowed",
                          isLight
                            ? "bg-gray-200 text-gray-600 hover:bg-gray-300 border border-gray-300"
                            : "bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700"
                        )}
                        title={
                          !isAudioSupported
                            ? "Voice recognition not supported in this browser"
                            : isRecording
                            ? "Stop listening"
                            : "Start voice input"
                        }
                      >
                        {isRecording ? (
                          <Square className="h-3 w-3" />
                        ) : (
                          <Mic className="w-3 h-3" />
                        )}
                      </Button>
                      <Button
                        onClick={() => handleSendMessage()}
                        disabled={
                          (!newMessage.trim() && attachedFiles.length === 0) ||
                          !selectedConversation
                        }
                        className={cn(
                          "rounded-full h-9 w-9 px-3 bg-gradient-primary hover:opacity-90",
                          isLight ? "shadow-md" : ""
                        )}
                      >
                        <Send className="w-2 h-2" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center space-y-4">
                <div className="mx-auto flex items-center justify-center">
                  {/* <Bot className="w-8 h-8 text-primary-foreground" /> */}
                  {shouldShowFinalytixLogo() ? (
                    <img
                      src={getFinalytixLogoByTheme(theme)}
                      alt="Finalytix powered by Cynthetix"
                      className="h-20 w-auto"
                    />
                  ) : (
                    <img
                      src={getCynthetixLogoByTheme(theme)}
                      alt="Syngentix"
                      className="h-20 w-auto"
                    />
                  )}
                </div>
                <h2 className="text-xl mt-3 font-extralight">
                  AI Assistant Ready
                </h2>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Conversation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <div className="flex flex-col items-center text-center space-y-6 py-6">
            <div className="relative">
              <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center animate-pulse">
                <AlertTriangle className="w-10 h-10 text-red-600 dark:text-red-400" />
              </div>
              <div className="absolute inset-0 w-20 h-20 border-2 border-red-300 dark:border-red-700 rounded-full animate-ping opacity-75"></div>
            </div>
            <div className="relative">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                <MessageSquare className="w-8 h-8 text-gray-600 dark:text-gray-400" />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-full h-0.5 bg-red-500 transform rotate-45 animate-pulse"></div>
              </div>
            </div>
            <div className="space-y-2">
              <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                Delete Conversation
              </DialogTitle>
              <DialogDescription className="text-gray-600 dark:text-gray-400">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  {selectedConversation?.title}{" "}
                </span>
                ?
              </DialogDescription>
              <p className="text-sm text-gray-500 dark:text-gray-500">
                This action cannot be undone. All messages in this conversation
                will be permanently deleted.
              </p>
            </div>
            <div className="flex space-x-3 w-full">
              <Button
                variant="outline"
                onClick={() => setIsDeleteDialogOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleDeleteConversation}
                disabled={loading}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                {loading ? (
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
    </div>
  );
};

export default ChatInterface;
