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
  Menu,
  MessageSquare,
  Mic,
  MicOff,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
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
import { useExternalApiService } from "@/services/useExternalApiService";
import { useSearchParams } from "react-router-dom";
import {
  getCynthetixLogoByTheme,
  shouldShowFinalytixLogo,
  getFinalytixLogoByTheme,
} from "../utils/logoUtils";
import { useTheme } from "../contexts/ThemeContext";
import FinalytixDataDisplay from "./FinalytixDataDisplay";
import { cn } from "@/lib/utils";
import { useVoiceRecorder } from "@/utils/hooks/useVoiceRecorder";
import { allowedExtensions } from "@/utils/common";

interface ExternalChatInterfaceProps {
  agentId: string;
  username: string;
  hideHeader?: boolean;
}

const ExternalChatInterface = ({
  agentId,
  username,
  hideHeader = false,
}: ExternalChatInterfaceProps) => {
  const [conversations, setConversations] = useState<ConversationListItem[]>(
    []
  );
  const [selectedConversation, setSelectedConversation] =
    useState<ConversationListItem | null>(null);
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
  // 🔹 attached files state
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  // 🔹 file input ref
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { get, post, delete: deleteRequest } = useExternalApiService(username);
  const [searchParams] = useSearchParams();
  const { theme, setTheme } = useTheme();

  const isLight = theme === "light";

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

  // Check if access=finalytics is passed
  const isFinalyticsAccess = searchParams.get("access") === "finalytics";

  // Auto-resize textarea based on content
  const adjustTextareaHeight = useCallback(() => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      textarea.style.height = "auto";
      const scrollHeight = textarea.scrollHeight;
      const maxHeight = 120;
      const newHeight = Math.min(Math.max(scrollHeight, 40), maxHeight);
      setTextareaHeight(newHeight);
      textarea.style.height = `${newHeight}px`;
    }
  }, []);

  // Reset textarea height when message is cleared
  useEffect(() => {
    if (newMessage === "") {
      setTextareaHeight(40);
      if (textareaRef.current) {
        textareaRef.current.style.height = "40px";
      }
    }
  }, [newMessage]);

  // Fetch conversations for the agent
  const fetchConversations = async () => {
    try {
      setLoading(true);
      setApiError(false);
      const response = await get<any[]>(`/conversations/${agentId}`);

      // Handle null or undefined response data
      if (!response.data || !Array.isArray(response.data)) {
        setConversations([]);
        return;
      }

      const data = response.data;

      // Transform API data to match UI structure
      const transformedConversations: ConversationListItem[] = data.map(
        (conv: any) => ({
          id: conv.conversation_id || conv.id,
          title:
            conv.summary ||
            conv.title ||
            `Conversation ${(conv.conversation_id || conv.id || "").slice(-8)}`,
          lastMessage: "Click to view messages",
          timestamp: conv.created_at
            ? new Date(conv.created_at * 1000).toISOString()
            : new Date().toISOString(),
          unread: 0,
        })
      );

      setConversations(transformedConversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      setApiError(true);
      setConversations([]); // Ensure conversations is always an array
      toast.error("Failed to load conversations");
    } finally {
      setLoading(false);
    }
  };

  // Fetch messages for a specific conversation
  const fetchMessages = async (conversationId: string) => {
    try {
      setLoadingMessages(true);
      setApiError(false);
      const response = await get<ApiConversationWithMessages>(
        `/conversation/${conversationId}`
      );

      // Handle null or undefined response data
      if (!response.data) {
        setConversationDetails(null);
        setMessages([]);
        return;
      }

      const data = response.data;
      setConversationDetails(data);

      // Map API messages to ApiMessage interface
      const mappedMessages: ApiMessage[] = (data.messages || []).map(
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

      if (data.response_id) {
        setLastResponseId(data.response_id);
      } else if (data.messages && data.messages.length > 0) {
        const lastMessage = data.messages[data.messages.length - 1];
        if (lastMessage.response_id) {
          setLastResponseId(lastMessage.response_id);
        }
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
      setApiError(true);
      // Set empty state on error
      setConversationDetails(null);
      setMessages([]);
      toast.error("Failed to load messages");
    } finally {
      setLoadingMessages(false);
    }
  };

  // Load conversations on component mount
  useEffect(() => {
    setSelectedConversation(null);
    fetchConversations();
  }, [agentId]);

  // Handle conversation selection
  const handleConversationSelect = async (
    conversation: ConversationListItem
  ) => {
    await stopRecording();
    await setNewMessage("");
    setTextareaHeight(40);
    if (textareaRef.current) textareaRef.current.style.height = "40px";
    setSelectedConversation(conversation);
    setLastResponseId(null);
    setMessages([]);
    await fetchMessages(conversation.id);
  };

  const handleSendMessage = async (messageOverride?: string) => {
    if (!selectedConversation) return;

    const rawText = messageOverride ?? newMessage;
    if (!rawText.trim() && attachedFiles.length === 0) return;

    const userMessageContent = rawText.trim();
    const files = attachedFiles;

    setNewMessage("");
    setTextareaHeight(40);
    stopRecording();

    // Format content with attachments for local display
    const { formatAttachmentsForContent } = await import("@/utils/common");
    const contentWithAttachments = await formatAttachmentsForContent(
      files,
      userMessageContent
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

    const userMessage: ApiMessage = {
      id: `temp_${Date.now()}`,
      content: contentWithAttachments,
      role: "user",
      conversation_id: selectedConversation.id,
      created_at: Date.now() / 1000,
      type: "message",
      files: localFiles, // Include files array for local files
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsThinking(true);
    setAttachedFiles([]);
    setTimeout(() => scrollToBottom(), 300);

    try {
      const messageData: SendMessageRequest = {
        conversation_id: selectedConversation.id,
        body: {
          previous_response_id: lastResponseId,
          input: [{ role: "user", content: userMessageContent }],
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

      const responseData = response.data;

      if (responseData.response_id) {
        setLastResponseId(responseData.response_id);
      }

      if (responseData.responses && responseData.responses.length > 0) {
        setMessages((prev) => [...prev, ...responseData.responses]);
        setTimeout(() => scrollToBottom(), 300);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => prev.filter((msg) => msg.id !== userMessage.id));
      setNewMessage(userMessageContent);
      toast.error("Failed to send message");
    } finally {
      setIsThinking(false);
      setAttachedFiles([]);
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
      const response: any = await post(`/conversation/${agentId}`, {});
      const conv = response.data;
      // Build a ConversationListItem from the API response
      const newConversation: any = {
        id: conv.conversation_id || conv.id,
        title:
          conv.summary ||
          conv.title ||
          `Conversation ${(conv.conversation_id || conv.id || "").slice(-8)}`,
        lastMessage: "Click to view messages",
        timestamp: conv.created_at
          ? new Date(conv.created_at * 1000).toISOString()
          : new Date().toISOString(),
        unread: 0,
      };
      // 1️⃣ Add it to the list (at the top)
      setConversations((prev) => [...prev, newConversation]);
      // 2️⃣ Make it the active one
      setSelectedConversation(newConversation);
      // 3️⃣ Reset messages state for this fresh chat
      setMessages([]);
      setConversationDetails(null);
      setLastResponseId(null);
      stopRecording();
      setNewMessage("");
      // 4️⃣ (Optional) In case backend creates a starter message
      fetchMessages(newConversation.id);
      toast.success("New conversation created");
    } catch (error) {
      console.error("Error creating conversation:", error);
      toast.error("Failed to create conversation");
    }
  };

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

  //   Voice Recorder Functionality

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
    onTranscriptChange: setNewMessage, // <-- this is your parent state setter
  });

  const [paletteCollapsed, setPaletteCollapsed] = useState<boolean>(false);

  const togglePaletteCollapse = useCallback(() => {
    const newCollapsed = !paletteCollapsed;
    setPaletteCollapsed(newCollapsed);
    // Don't persist collapse state - always reset on page load
    // Don't reset palette mode when collapsing - preserve user's choice
  }, [paletteCollapsed]);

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

  // Handle textarea input
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setNewMessage(e.target.value);
    adjustTextareaHeight();
  };

  // Handle Enter key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      {!hideHeader && (
        <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className=" px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {isFinalyticsAccess ? (
                  <img
                    src={getFinalytixLogoByTheme(theme)}
                    alt="Finalytix powered by Cynthetix"
                    className="h-14 w-auto"
                  />
                ) : (
                  <>
                    <img
                      src={getCynthetixLogoByTheme(theme)}
                      alt="Syngentix"
                      className="h-14 w-auto"
                    />
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Welcome, {username}
                      </p>
                    </div>
                  </>
                )}
              </div>
              <div className="flex items-center space-x-4">
                {isFinalyticsAccess && <FinalytixDataDisplay />}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Chat Interface */}
      <div className="">
        <div className="flex  h-[calc(100vh-57px)] overflow-hidden">
          <div
            className={cn(
              "h-full overflow-y-hidden transition-all duration-200 flex-shrink-0",
              paletteCollapsed ? "lg:w-[3%]" : "lg:w-1/6"
            )}
          >
            <Card className="shadow-card border-none rounded-none h-[calc(100vh-57px)]">
              <CardContent className="p-0 h-full overflow-y-hidden">
                <div
                  className={`${
                    !paletteCollapsed ? "px-6" : "flex justify-center"
                  }  mt-2 h-auto`}
                >
                  <div className="flex items-center justify-between">
                    {!paletteCollapsed && (
                      <>
                        <div className="text-md font-semibold">
                          Conversations
                        </div>
                      </>
                    )}
                    <div className="flex gap-1">
                      {!paletteCollapsed && (
                        <>
                          <button
                            onClick={handleCreateNewChat}
                            title={
                              paletteCollapsed
                                ? "Expand sidebar"
                                : "Collapse sidebar"
                            }
                            className={`${
                              isLight
                                ? "hover:bg-gray-200"
                                : "hover:bg-[#060a26]"
                            } p-2 rounded-md`}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        onClick={togglePaletteCollapse}
                        title={
                          paletteCollapsed
                            ? "Expand sidebar"
                            : "Collapse sidebar"
                        }
                        className={`${
                          isLight ? "hover:bg-gray-200" : "hover:bg-[#060a26]"
                        } p-2 rounded-md`}
                      >
                        {paletteCollapsed ? (
                          <PanelLeftOpen className="w-4 h-4" />
                        ) : (
                          <PanelLeftClose className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
                {!paletteCollapsed && <hr className="my-2" />}
                {!paletteCollapsed && (
                  <ScrollArea className="h-full scrollbar-modern">
                    <div className="space-y-1 p-3 pb-16">
                      {loading ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        </div>
                      ) : Array.isArray(conversations) &&
                        conversations?.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          <MessageSquare className="w-12 h-12 mx-auto mb-2 opacity-50" />
                          <p className="text-sm">No conversations yet</p>
                        </div>
                      ) : (
                        (Array.isArray(conversations)
                          ? conversations
                          : []
                        )?.map((conversation, index) => (
                          <div
                            key={conversation.id}
                            className={`px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 animate-fade-in hover-scale group ${
                              selectedConversation?.id === conversation.id
                                ? "bg-primary/10 border-l-2 border-l-primary"
                                : "hover:bg-secondary/50"
                            } ${
                              index === conversations.length - 1 ? "mb-6" : ""
                            }`}
                            style={{ animationDelay: `${index * 0.1}s` }}
                          >
                            <div className="flex items-start justify-between">
                              <div
                                className="flex-1"
                                onClick={async () => {
                                  await handleConversationSelect(conversation);
                                  setNewMessage("");
                                  stopRecording();
                                }}
                              >
                                <h4 className="font-medium text-sm truncate">
                                  {conversation?.title}
                                </h4>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {new Date(
                                    conversation?.timestamp
                                  ).toLocaleDateString()}
                                </p>
                              </div>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={(e) => e.stopPropagation()}
                                    aria-label={`Conversation menu for ${conversation.title}`}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    <MoreHorizontal className="w-4 h-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align="end"
                                  className="w-48"
                                >
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedConversation(conversation);
                                      confirmDeleteConversation();
                                    }}
                                    className="text-red-600 cursor-pointer focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950"
                                  >
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Delete Conversation
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </div>
          {/* Chat Messages */}
          <div className="border border-r-1" />
          <Card
            className={cn(
              "shadow-card rounded-none border-none flex flex-col h-[calc(100vh-57px)] overflow-hidden",
              paletteCollapsed ? "lg:w-[97%]" : "lg:w-5/6"
            )}
          >
            {selectedConversation ? (
              <>
                {/* Messages */}
                <CardContent className="flex flex-col h-full p-0 overflow-hidden">
                  <div
                    ref={messagesContainerRef}
                    className="flex-1 overflow-y-auto px-4 py-4 pr-2 scrollbar-modern overflow-x-visible"
                  >
                    {loadingMessages ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                      </div>
                    ) : !messages || messages.length === 0 ? (
                      <div className="flex flex-col h-full items-center justify-center py-12 space-y-4 text-center">
                        <img
                          src={getFinalytixLogoByTheme(theme)}
                          alt="Finalytix powered by Cynthetix"
                          className="h-20 w-auto "
                        />
                        <h2 className="text-xl font-extralight">
                          How can I help you today?
                        </h2>
                        {/* Quick action buttons */}
                        <div className="flex flex-wrap justify-center gap-4">
                          <button
                            type="button"
                            className="min-w-[220px] px-6 py-3 rounded-2xl bg-slate-100 text-slate-900 text-sm font-medium shadow-sm border border-slate-200 hover:bg-slate-200 hover:shadow-md transition-all dark:bg-slate-800 dark:text-slate-50 dark:border-slate-700 dark:hover:bg-slate-700"
                            onClick={() =>
                              handleSendMessage("Portfolio Performance")
                            }
                          >
                            Portfolio Performance
                          </button>
                          <button
                            type="button"
                            className="min-w-[220px] px-6 py-3 rounded-2xl bg-slate-100 text-slate-900 text-sm font-medium shadow-sm border border-slate-200 hover:bg-slate-200 hover:shadow-md transition-all dark:bg-slate-800 dark:text-slate-50 dark:border-slate-700 dark:hover:bg-slate-700"
                            onClick={() => handleSendMessage("Beta of Stocks")}
                          >
                            Beta of Stocks
                          </button>
                          <button
                            type="button"
                            className="min-w-[220px] px-6 py-3 rounded-2xl bg-slate-100 text-slate-900 text-sm font-medium shadow-sm border border-slate-200 hover:bg-slate-200 hover:shadow-md transition-all dark:bg-slate-800 dark:text-slate-50 dark:border-slate-700 dark:hover:bg-slate-700"
                            onClick={() =>
                              handleSendMessage("Volatility of Stocks")
                            }
                          >
                            Volatility of Stocks
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {messages?.map((message, index) => {
                          const isUserMessage = message.role === "user";
                          return (
                            <div
                              key={message.id}
                              className={`flex w-full animate-fade-in chat-message-spacing ${
                                isUserMessage ? "justify-end" : "justify-start"
                              }`}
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
                                      message.role === "assistant"
                                        ? "bg-gradient-primary text-primary-foreground"
                                        : "bg-secondary"
                                    }
                                  >
                                    {message.role === "assistant" ? (
                                      <Bot className="w-4 h-4" />
                                    ) : (
                                      "U"
                                    )}
                                  </AvatarFallback>
                                </Avatar>
                                <div
                                  className={`rounded-lg px-3 py-1 w-full chat-message-container text-sm group relative ${
                                    isUserMessage
                                      ? "bg-primary text-primary-foreground user-message-container"
                                      : "bg-secondary ai-message-container"
                                  }`}
                                >
                                  <MessageContent
                                    message={message}
                                    isExternal={true}
                                    username={username}
                                    selectedConversation={selectedConversation}
                                    isUserMessage={isUserMessage}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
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
                                    />
                                    <div
                                      className="w-2 h-2 bg-primary rounded-full animate-bounce"
                                      style={{ animationDelay: "150ms" }}
                                    />
                                    <div
                                      className="w-2 h-2 bg-primary rounded-full animate-bounce"
                                      style={{ animationDelay: "300ms" }}
                                    />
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
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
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
                              {String(
                                Math.floor(recordingDuration / 60)
                              ).padStart(2, "0")}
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
                      {attachedFiles?.length > 0 && (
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
                              isThinking ||
                              loadingMessages ||
                              !selectedConversation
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
                              (!newMessage.trim() &&
                                attachedFiles.length === 0) ||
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
                </CardContent>
              </>
            ) : (
              <CardContent className="flex flex-col items-center h-full justify-center text-center w-full space-y-2 py-6">
                {isFinalyticsAccess ? (
                  <img
                    src={getFinalytixLogoByTheme(theme)}
                    alt="Finalytix powered by Cynthetix"
                    className="h-20 w-auto mx-auto"
                  />
                ) : (
                  <>
                    <img
                      src={getCynthetixLogoByTheme(theme)}
                      alt="Syngentix"
                      className="h-20 w-auto mx-auto"
                    />
                  </>
                )}
                <h2 className="text-xl mt-3 font-extralight">
                  AI Assistant Ready
                </h2>
              </CardContent>
            )}
          </Card>

          {/* Delete Confirmation Dialog */}
          <Dialog
            open={isDeleteDialogOpen}
            onOpenChange={setIsDeleteDialogOpen}
          >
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
                      "{selectedConversation?.title}"
                    </span>
                    ?
                  </DialogDescription>
                  <p className="text-sm text-gray-500 dark:text-gray-500">
                    This action cannot be undone. All messages in this
                    conversation will be permanently deleted.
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
      </div>
    </div>
  );
};

export default ExternalChatInterface;
