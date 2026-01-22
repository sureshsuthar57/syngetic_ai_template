import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Zap, Loader2 } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { WorkflowLog } from "@/types/workflow";
import { fetchWorkflowLogs } from "@/services/workflowLogsService";
import { useToast } from "@/hooks/use-toast";
import WorkflowLogsModal from "./WorkflowLogsModal";

interface WorkflowLogsButtonProps {
  conversationId: string;
  messageId: string;
  className?: string;
  isUserMessage?: boolean;
}

const WorkflowLogsButton: React.FC<WorkflowLogsButtonProps> = ({
  conversationId,
  messageId,
  className = "",
  isUserMessage,
}) => {
  const { theme } = useTheme();
  const isDarkMode = theme === "dark";
  const { toast } = useToast();
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [logs, setLogs] = useState<WorkflowLog[] | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleClick = async (e?: React.MouseEvent) => {
    // 🔐 don’t let the message background click handler fire
    e?.stopPropagation();

    if (logs !== null) {
      setIsModalOpen(true);
      return;
    }

    setIsLoading(true);
    try {
      const fetchedLogs = await fetchWorkflowLogs(conversationId, messageId);
      setLogs(fetchedLogs);
      setIsModalOpen(true);
    } catch (error) {
      console.error("Error fetching workflow logs:", error);
      toast({
        title: "Error",
        description: "Failed to load workflow logs",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div
        className={`
          cursor-pointer 
          opacity-0 group-hover:opacity-100 
          transition-all duration-200 ease-in-out 
          z-20             
          pointer-events-auto
          ${className}
        `}
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => handleClick(e)}   
          disabled={isLoading}
          className={`
            h-8 w-8 p-0 rounded-full workflow-btn-hover
            ${
              isDarkMode
                ? "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-slate-100"
                : "bg-white hover:bg-gray-100 text-gray-600 hover:text-gray-800"
            }
            shadow-lg border border-gray-200 dark:border-slate-600
            ${isVisible ? "scale-100" : "scale-95"}
          `}
          title="View Workflow Logs"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4" />
          )}
        </Button>
      </div>
      <WorkflowLogsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        logs={logs}
        conversationId={conversationId}
      />
    </>
  );
};


export default WorkflowLogsButton;
