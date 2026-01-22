import React, { useState, useEffect, useRef, useMemo } from "react";

import { ApiMessage } from "@/services/chatService";
import ChartRenderer from "./ChartRenderer";
import {
  extractChartDataFromMessage,
  parseChartDataFromText,
} from "@/utils/chartUtils";
import {
  getIconButtonClass,
  handleAttachmentDownload,
  htmlTableToChartData,
  isOutgoing,
  parseAttachmentsFromContent,
  stripTextForTTS,
} from "@/utils/common";
import {
  PauseCircle,
  Volume2,
  FileSpreadsheet,
  FileText,
  Loader2,
  Download,
} from "lucide-react";

import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";
import { Switch } from "./ui/switch";
import { AzureTTSService, getAzureTTSConfig } from "@/services/azureTtsService";
import { toast } from "sonner";
import { API_CONFIG } from "@/config/env";
import axios from "axios";
import BaseService from "@/services/baseService";
import { setExternalUserEmail } from "@/services/useExternalApiService";
import {
  getExcelFileLogo,
  getPdfFileLogo,
  getTtsIcon,
  getTtsPauseIcon,
} from "@/utils/logoUtils";
import WorkflowLogsButton from "./WorkflowLogsButton";

interface MessageContentProps {
  message: ApiMessage;
  isExternal?: boolean;
  username?: string;
  selectedConversation?: any;
  isUserMessage?: any;
}

interface LinkInfo {
  url: string;
  isImage: boolean;
  isWorking: boolean;
  index: number;
  length: number;
}

const MessageContent: React.FC<MessageContentProps> = ({
  message,
  isExternal = false,
  username,
  selectedConversation,
  isUserMessage,
}) => {
  const [linkStatuses, setLinkStatuses] = useState<
    Map<string, { isWorking: boolean; isImage: boolean }>
  >(new Map());

  const { theme, setTheme } = useTheme();

  const isLight = theme === "light";

  // Set external user email if needed
  useEffect(() => {
    if (isExternal && username) {
      setExternalUserEmail(username);
    }
  }, [isExternal, username]);

  // 🔊 TTS state
  const [ttsState, setTtsState] = useState<"idle" | "playing" | "paused">(
    "idle"
  );
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const azureTtsServiceRef = useRef<AzureTTSService | null>(null);

  const [showTableAsChart, setShowTableAsChart] = useState(false);
  const [showChartAsTable, setShowChartAsTable] = useState(false);

  const [downloadFile, setDownloadFile] = useState({
    excel: false,
    pdf: false,
  });

  // Handle null/undefined message
  if (!message) {
    return (
      <div className="text-muted-foreground text-sm">Message not available</div>
    );
  }

  const content = message.content || "";

  const { cleanText, attachments } = useMemo(
    () => parseAttachmentsFromContent(content),
    [content]
  );

  // Plain text version of the content for TTS
  const plainText = useMemo(() => stripTextForTTS(content), [content]);

  // Get TTS text: use tts_summary if available (not null, undefined, or empty), otherwise use plainText
  const ttsText = useMemo(() => {
    const ttsSummary = message.tts_summary;
    // Check if tts_summary exists and is not null, undefined, or empty string
    if (
      ttsSummary !== null &&
      ttsSummary !== undefined &&
      ttsSummary.trim() !== ""
    ) {
      return ttsSummary;
    }
    // Fallback to plainText (content) if tts_summary is null, undefined, or empty
    return plainText;
  }, [message.tts_summary, plainText]);

  // Check if we should use Azure TTS (if tts_summary exists and config is available)
  const shouldUseAzureTTS = useMemo(() => {
    const ttsSummary = message.tts_summary;
    const hasValidTtsSummary =
      ttsSummary !== null &&
      ttsSummary !== undefined &&
      ttsSummary.trim() !== "";
    return hasValidTtsSummary && !!getAzureTTSConfig();
  }, [message.tts_summary]);

  // Initialize Azure TTS service if needed
  useEffect(() => {
    if (shouldUseAzureTTS && !azureTtsServiceRef.current) {
      const config = getAzureTTSConfig();
      if (config) {
        azureTtsServiceRef.current = new AzureTTSService(config);
      }
    }
    return () => {
      // Cleanup on unmount
      if (azureTtsServiceRef.current) {
        azureTtsServiceRef.current.dispose();
        azureTtsServiceRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setTtsState("idle");
    };
  }, [shouldUseAzureTTS]);

  // Helper function to use browser TTS
  const useBrowserTTS = useMemo(() => {
    return () => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setTtsState("idle");
        return;
      }

      const synth = window.speechSynthesis;
      if (synth.speaking || synth.paused) {
        synth.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(ttsText);
      utteranceRef.current = utterance;

      utterance.onend = () => {
        utteranceRef.current = null;
        setTtsState("idle");
      };
      utterance.onerror = () => {
        utteranceRef.current = null;
        setTtsState("idle");
      };
      utterance.onpause = () => {
        setTtsState("paused");
      };
      utterance.onresume = () => {
        setTtsState("playing");
      };
      synth.speak(utterance);
      setTtsState("playing");
    };
  }, [ttsText]);

  // Toggle play/stop TTS
  const handleToggleSpeak = async () => {
    if (!ttsText) return;
    const azureTtsService = azureTtsServiceRef.current;

    // If idle -> start speaking
    if (ttsState === "idle") {
      if (shouldUseAzureTTS && azureTtsService) {
        // Use Azure TTS
        try {
          setTtsState("playing");
          await azureTtsService.synthesize(ttsText);
          setTtsState("idle");
        } catch (error) {
          console.error("Azure TTS error:", error);
          // Fallback to browser TTS
          useBrowserTTS();
        }
      } else {
        // Use browser TTS
        useBrowserTTS();
      }
      return;
    }

    // If playing -> pause
    if (ttsState === "playing") {
      if (shouldUseAzureTTS && azureTtsService) {
        azureTtsService.pause();
        setTtsState("paused");
      } else {
        const synth = window.speechSynthesis;
        if (synth.speaking && !synth.paused) {
          synth.pause();
          setTtsState("paused");
        } else {
          synth.cancel();
          setTtsState("idle");
          utteranceRef.current = null;
        }
      }
      return;
    }

    // If paused -> resume
    if (ttsState === "paused") {
      if (shouldUseAzureTTS && azureTtsService) {
        azureTtsService.resume();
        setTtsState("playing");
      } else {
        const synth = window.speechSynthesis;
        try {
          if (synth.paused) {
            synth.resume();
            setTtsState("playing");
            return;
          }
          synth.resume();
          if (synth.speaking && !synth.paused) {
            setTtsState("playing");
            return;
          }
        } catch (err) {
          // resume may throw, fallback to restart
        }

        // Fallback: restart the utterance
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(ttsText);
        utteranceRef.current = utterance;

        utterance.onend = () => {
          utteranceRef.current = null;
          setTtsState("idle");
        };
        utterance.onerror = () => {
          utteranceRef.current = null;
          setTtsState("idle");
        };
        utterance.onpause = () => setTtsState("paused");
        utterance.onresume = () => setTtsState("playing");

        synth.speak(utterance);
        setTtsState("playing");
      }
      return;
    }
  };

  // Function to detect markdown images: ![alt](url)
  const detectMarkdownImages = (text: string): LinkInfo[] => {
    // Match markdown image syntax: ![alt](url)
    // The URL can contain query parameters, so we match until the closing paren
    const markdownImageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
    const links: LinkInfo[] = [];
    let match;

    while ((match = markdownImageRegex.exec(text)) !== null) {
      const url = match[2].trim();
      // Check if it's an image by extension or common image hosting domains
      const isImage =
        /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)(\?[^\s]*)?$/i.test(url) ||
        url.includes("imgix.net") ||
        url.includes("image") ||
        url.includes("cdn") ||
        url.includes("static");

      if (isImage && url.startsWith("http")) {
        links.push({
          url,
          isImage: true,
          isWorking: false, // Will be updated after checking
          index: match.index,
          length: match[0].length, // Full markdown syntax length
        });
      }
    }

    return links;
  };

  // Function to detect all URLs in text
  const detectLinks = (text: string): LinkInfo[] => {
    const urlRegex = /https?:\/\/[^\s\)]+/gi; // Updated to stop at closing paren for markdown
    const links: LinkInfo[] = [];
    let match;

    while ((match = urlRegex.exec(text)) !== null) {
      // Skip if this URL is part of a markdown image (already handled)
      const beforeMatch = text.substring(0, match.index);
      const isInMarkdownImage = /!\[([^\]]*)\]\($/.test(beforeMatch);

      if (!isInMarkdownImage) {
        const url = match[0];
        const isImage =
          /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)(\?[^\s]*)?$/i.test(url) ||
          url.includes("imgix.net") ||
          url.includes("image");

        links.push({
          url,
          isImage,
          isWorking: false, // Will be updated after checking
          index: match.index,
          length: url.length,
        });
      }
    }

    return links;
  };

  // Function to check if a link is working
  const checkLinkStatus = async (
    url: string
  ): Promise<{ isWorking: boolean; isImage: boolean }> => {
    const isImage =
      /\.(jpg|jpeg|png|gif|webp|svg|bmp|ico)(\?[^\s]*)?$/i.test(url) ||
      url.includes("imgix.net") ||
      url.includes("image");

    // For image links, we'll try to load them to check if they work
    if (isImage) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ isWorking: true, isImage: true });
        img.onerror = () => resolve({ isWorking: false, isImage: true });
        img.src = url;
      });
    }

    // For non-image links, we'll assume they work and let the browser handle errors
    return { isWorking: true, isImage: false };
  };

  // Check all links when content changes
  useEffect(() => {
    const checkAllLinks = async () => {
      // Get both markdown images and regular links
      const markdownImages = detectMarkdownImages(content);
      const regularLinks = detectLinks(content);

      // Combine all links, prioritizing markdown images
      const allLinks = [...markdownImages, ...regularLinks];
      const newLinkStatuses = new Map();

      // Check all links in parallel
      const statusPromises = allLinks.map(async (link) => {
        const status = await checkLinkStatus(link.url);
        return { url: link.url, status };
      });

      const results = await Promise.all(statusPromises);
      results.forEach(({ url, status }) => {
        newLinkStatuses.set(url, status);
      });

      setLinkStatuses(newLinkStatuses);
    };

    checkAllLinks();
  }, [content]);

  // Function to render formatted text with bold support
  const renderFormattedText = (text: string): React.ReactNode => {
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;

    // Find all **bold** patterns
    const boldRegex = /\*\*(.*?)\*\*/g;
    let match;

    while ((match = boldRegex.exec(text)) !== null) {
      // Add text before bold
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }

      // Add bold text
      parts.push(
        <strong key={match.index} className="font-semibold">
          {match[1]}
        </strong>
      );

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  // Function to process bold text
  const processBoldText = (text: string): React.ReactNode => {
    const boldRegex = /\*\*(.*?)\*\*/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;

    while ((match = boldRegex.exec(text)) !== null) {
      // Add text before bold
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }

      // Add bold text
      parts.push(
        <strong key={match.index} className="font-semibold">
          {match[1]}
        </strong>
      );

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  // Function to sanitize HTML content for security
  const sanitizeHtml = (html: string): string => {
    const allowedTags = [
      "table",
      "tr",
      "td",
      "th",
      "thead",
      "tbody",
      "tfoot",
      "caption",
      "col",
      "colgroup",
    ];
    const allowedAttributes = [
      "border",
      "cellpadding",
      "cellspacing",
      "width",
      "height",
      "align",
      "valign",
      "colspan",
      "rowspan",
    ];

    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = html;

    const scripts = tempDiv.querySelectorAll(
      "script, style, iframe, object, embed, form, input, button"
    );
    scripts.forEach((el) => el.remove());

    const allElements = tempDiv.querySelectorAll("*");
    allElements.forEach((el) => {
      const tagName = el.tagName.toLowerCase();
      if (allowedTags.includes(tagName)) {
        const attributes = Array.from(el.attributes);
        attributes.forEach((attr) => {
          if (!allowedAttributes.includes(attr.name.toLowerCase())) {
            el.removeAttribute(attr.name);
          }
        });
      } else {
        const parent = el.parentNode;
        if (parent) {
          while (el.firstChild) parent.insertBefore(el.firstChild, el);
          parent.removeChild(el);
        }
      }
    });

    // *** Responsive + Auto Width Logic ***
    const tables = tempDiv.querySelectorAll("table");
    tables.forEach((table) => {
      const t = table as HTMLTableElement;
      t.style.width = "100%";
      t.style.maxWidth = "100%";
      t.style.borderCollapse = "collapse";

      // 🚀 MAGIC LINE: Column width auto based on content
      t.style.tableLayout = "auto";
    });

    const headers = tempDiv.querySelectorAll("th");
    headers.forEach((th) => {
      const cell = th as HTMLTableCellElement;
      cell.style.padding = "8px";
      // Header determines width based on content length
      cell.style.whiteSpace = "nowrap";
    });

    const cells = tempDiv.querySelectorAll("td");
    cells.forEach((td) => {
      const cell = td as HTMLTableCellElement;
      cell.style.padding = "8px";
      // Long content wraps only after header width logic applies
      cell.style.wordBreak = "break-word";
      cell.style.whiteSpace = "normal";
    });

    return tempDiv.innerHTML;
  };

  // Function to process HTML content and convert to React elements
  const processHtmlContent = (html: string): React.ReactNode => {
    const sanitizedHtml = sanitizeHtml(html);

    // Use dangerouslySetInnerHTML for safe, sanitized HTML with Tailwind styling
    return (
      <div
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        className="html-content"
        style={{
          width: "100%",
          maxWidth: "100%",
          overflowX: "auto",
          display: "block",
        }}
      ></div>
    );
  };

  const isSeparatorLine = (line: string) => {
    const trimmed = line.trim();
    // pattern: | --- | :---: | --- | etc
    return /^\|(\s*:?-+:?\s*\|)+\s*$/.test(trimmed);
  };

  // Function to convert markdown table to HTML
  const markdownTableToHtml = (markdown: string): string => {
    const rawLines = markdown.trim().split("\n");
    const lines = rawLines.filter((l) => l.trim() !== "");
    if (lines.length < 2) return markdown;

    // Check if it's a markdown table (starts with | and has a separator line)
    const allLookLikeTable = lines.every((line) => {
      const t = line.trim();
      return t.startsWith("|") && t.endsWith("|");
    });

    if (!allLookLikeTable) return markdown;

    // header row (first line)
    const headerRow = lines[0]
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());

    // find separator line (usually second line)
    let separatorIndex = 1;
    if (
      separatorIndex < lines.length &&
      isSeparatorLine(lines[separatorIndex])
    ) {
      separatorIndex++;
    }

    // everything after separator line is data
    const dataRows = lines.slice(separatorIndex);

    if (dataRows.length === 0) {
      // not a real table, bail out
      return markdown;
    }

    // build HTML table
    let html = '<table border="1">\n';

    // header
    html += "  <tr>\n";
    headerRow.forEach((cell) => {
      html += `    <th>${cell}</th>\n`;
    });
    html += "  </tr>\n";

    // data rows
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

  // Function to detect markdown tables in text
  const findMarkdownTables = (
    text: string
  ): Array<{ start: number; end: number; content: string }> => {
    const lines = text.split("\n");
    const tables: Array<{ start: number; end: number; content: string }> = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Check if this line starts a markdown table
      if (line.startsWith("|") && line.endsWith("|")) {
        let tableStart = i;
        let tableEnd = i;

        // Find the end of the table
        for (let j = i + 1; j < lines.length; j++) {
          const nextLine = lines[j].trim();
          if (nextLine.startsWith("|") && nextLine.endsWith("|")) {
            tableEnd = j;
          } else if (nextLine === "" || !nextLine.startsWith("|")) {
            break;
          }
        }

        // Check if this is a valid table (has separator line)
        let hasSeparator = false;
        for (let k = tableStart; k <= tableEnd; k++) {
          if (isSeparatorLine(lines[k])) {
            hasSeparator = true;
            break;
          }
        }

        if (hasSeparator && tableEnd > tableStart) {
          const tableContent = lines.slice(tableStart, tableEnd + 1).join("\n");
          tables.push({
            start: tableStart,
            end: tableEnd,
            content: tableContent,
          });
          i = tableEnd; // Skip to end of table
        }
      }
    }

    return tables;
  };

  // Function to detect and extract HTML content from text
  const extractHtmlContent = (
    text: string
  ): { html: string; text: string; hasHtml: boolean } => {
    // Look for HTML table patterns (outside of code blocks)
    const tableRegex = /<table[^>]*>[\s\S]*?<\/table>/gi;
    const htmlMatches = text.match(tableRegex);

    // Look for markdown tables
    const markdownTables = findMarkdownTables(text);

    let htmlContent = "";
    let textWithoutTables = text;

    // Process HTML tables first (only if they're not in code blocks)
    if (htmlMatches && htmlMatches.length > 0) {
      htmlContent += htmlMatches.join("");
      textWithoutTables = textWithoutTables.replace(tableRegex, "").trim();
    }

    // Process markdown tables
    if (markdownTables.length > 0) {
      // Process tables in reverse order to maintain correct indices
      markdownTables.reverse().forEach((table) => {
        const htmlTable = markdownTableToHtml(table.content);
        if (htmlTable !== table.content) {
          htmlContent += htmlTable;
          // Remove the markdown table from text content
          const lines = textWithoutTables.split("\n");
          lines.splice(table.start, table.end - table.start + 1);
          textWithoutTables = lines.join("\n").trim();
        }
      });
    }

    if (htmlContent) {
      return {
        html: htmlContent,
        text: textWithoutTables,
        hasHtml: true,
      };
    }

    return {
      html: "",
      text: text,
      hasHtml: false,
    };
  };

  // Function to clean only table-related code blocks from text
  const cleanTableCodeBlocks = (text: string): string => {
    // Remove only code blocks that contain HTML tables or markdown tables
    const codeBlockRegex = /```[\s\S]*?```/g;
    const matches = text.match(codeBlockRegex);

    if (!matches) return text;

    let cleanedText = text;

    matches.forEach((match) => {
      // Check if this code block contains table content
      const isTableCodeBlock =
        match.includes("<table") ||
        (match.includes("|") && match.includes("-"));

      if (isTableCodeBlock) {
        // Remove this table code block
        cleanedText = cleanedText.replace(match, "").trim();
      }
    });

    return cleanedText;
  };

  // Function to extract HTML tables from code blocks
  const extractHtmlTablesFromCodeBlocks = (
    text: string
  ): { html: string; text: string; hasHtml: boolean } => {
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const matches = text.match(codeBlockRegex);

    if (!matches) return { html: "", text: text, hasHtml: false };

    let htmlContent = "";
    let cleanedText = text;

    matches.forEach((match) => {
      // Check if this code block contains HTML table
      if (match.includes("<table")) {
        // Extract the HTML table from the code block
        const tableMatch = match.match(/<table[\s\S]*?<\/table>/);
        if (tableMatch) {
          htmlContent += tableMatch[0];
          // Remove the entire code block from text
          cleanedText = cleanedText.replace(match, "").trim();
        }
      }
    });

    if (htmlContent) {
      return {
        html: htmlContent,
        text: cleanedText,
        hasHtml: true,
      };
    }

    return { html: "", text: text, hasHtml: false };
  };

  // Function to process content with proper list handling
  const processContent = (text: string) => {
    // First extract HTML tables from code blocks
    const {
      html: htmlFromCodeBlocks,
      text: textWithoutHtmlCodeBlocks,
      hasHtml: hasHtmlFromCodeBlocks,
    } = extractHtmlTablesFromCodeBlocks(text);

    // Then check if content contains HTML tables in regular text
    const {
      html: htmlFromText,
      text: cleanText,
      hasHtml: hasHtmlFromText,
    } = extractHtmlContent(textWithoutHtmlCodeBlocks);

    // Combine HTML content
    const allHtml = htmlFromCodeBlocks + htmlFromText;
    const hasAnyHtml = hasHtmlFromCodeBlocks || hasHtmlFromText;

    if (hasAnyHtml) {
      const textContent = processTextContent(cleanText);
      const htmlContent = processHtmlContent(allHtml);
      const tableChartData = htmlTableToChartData(allHtml);

      return (
        <div data-debug="content-with-html-tables">
          {/* Text above the table */}
          {textContent}
          {/* Toggle row */}
          <div className="flex items-center justify-start gap-2 mt-2">
            <span className="text-md text-muted-foreground">
              {showTableAsChart ? "Table view" : "Chart view"}
            </span>
            <Switch
              checked={showTableAsChart}
              onCheckedChange={(checked) => setShowTableAsChart(checked)}
            />
          </div>
          {/* Table / Chart without extra spacing */}
          {showTableAsChart && tableChartData ? (
            <div
              className="mt-4 chart-content"
              style={{ width: "100%", maxWidth: "100%" }}
            >
              <ChartRenderer
                chartData={tableChartData}
                className="w-full"
                compact={true}
              />
            </div>
          ) : (
            htmlContent
          )}
        </div>
      );
    }

    // Original text processing logic - use original text to preserve non-table code blocks
    return processTextContent(text);
  };

  // Function to render code blocks with proper text processing
  const renderCodeBlocks = (text: string): React.ReactNode => {
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(text)) !== null) {
      // Add text before code block with full text processing
      if (match.index > lastIndex) {
        const textBefore = text.slice(lastIndex, match.index);
        if (textBefore.trim()) {
          parts.push(
            <div key={`text-${match.index}`} className="mb-2">
              {processTextContentWithoutCodeBlocks(textBefore)}
            </div>
          );
        }
      }

      // Add code block
      const language = match[1] || "";
      const code = match[2];
      parts.push(
        <div key={`code-${match.index}`} className="my-4">
          <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg overflow-x-auto border border-gray-200 dark:border-gray-700">
            <code className={`language-${language}`}>{code}</code>
          </pre>
        </div>
      );

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text after last code block with full text processing
    if (lastIndex < text.length) {
      const remainingText = text.slice(lastIndex);
      if (remainingText.trim()) {
        parts.push(
          <div key="text-final">
            {processTextContentWithoutCodeBlocks(remainingText)}
          </div>
        );
      }
    }

    return parts.length > 0 ? parts : processTextContentWithoutCodeBlocks(text);
  };

  // Helper: inline markdown (currently only bold, reuse your existing helper)
  const processInlineMarkdown = (text: string): React.ReactNode => {
    return processBoldText(text);
  };

  // Function to process text content without code blocks (for use within code block rendering)
  const processTextContentWithoutCodeBlocks = (text: string) => {
    // handle both \n and \r\n
    const lines = text.split(/\r?\n/);
    const blocks: React.ReactNode[] = [];

    let currentListItems: React.ReactNode[] = [];
    let currentListType: "ordered" | "unordered" | null = null;

    const flushList = () => {
      if (!currentListItems.length || !currentListType) return;

      const key = `list-${blocks.length}`;

      if (currentListType === "ordered") {
        blocks.push(
          <div key={key} className="mb-2">
            <ol className="list-decimal list-inside space-y-1">
              {currentListItems}
            </ol>
          </div>
        );
      } else {
        blocks.push(
          <div key={key} className="mb-2">
            <ul className="list-disc list-inside space-y-1">
              {currentListItems}
            </ul>
          </div>
        );
      }

      currentListItems = [];
      currentListType = null;
    };

    lines.forEach((rawLine, index) => {
      // keep left indentation for list detection, trim only right side
      const line = rawLine.replace(/\s+$/, "");
      const trimmed = line.trim();

      // completely empty line => paragraph break
      if (!trimmed) {
        flushList();
        // optional spacing between paragraphs
        blocks.push(<div key={`blank-${index}`} className="h-2" />);
        return;
      }

      // ----- HEADING SUPPORT: #, ##, ### etc. -----
      const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
      if (headingMatch) {
        flushList();
        const level = Math.min(headingMatch[1].length, 6);
        const Tag = `h${level}` as unknown as keyof JSX.IntrinsicElements;

        blocks.push(
          <Tag
            key={`h-${index}`}
            className="font-semibold mt-2 mb-1 text-foreground"
          >
            {processInlineMarkdown(headingMatch[2])}
          </Tag>
        );
        return;
      }

      // ----- LIST ITEM SUPPORT -----
      // Matches: optional indent + (-|*|+|1.|1)) + space + text
      const listMatch = line.match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);

      if (listMatch) {
        const bullet = listMatch[2];
        const itemText = listMatch[3];

        const type: "ordered" | "unordered" = /^\d+[.)]$/.test(bullet)
          ? "ordered"
          : "unordered";

        if (!currentListType || currentListType !== type) {
          flushList();
          currentListType = type;
        }

        currentListItems.push(
          <li key={`li-${index}`} className="text-gray-700 dark:text-gray-300">
            {processInlineMarkdown(itemText)}
          </li>
        );
        return;
      }

      // ----- NORMAL PARAGRAPH -----
      flushList();
      blocks.push(
        <p key={`p-${index}`} className="mb-2">
          {processInlineMarkdown(trimmed)}
        </p>
      );
    });

    // flush any pending list at the end
    flushList();

    return blocks;
  };

  // Function to process text content (original logic)
  const processTextContent = (text: string) => {
    // Check if text contains code blocks
    const hasCodeBlocks = /```[\s\S]*?```/.test(text);

    if (hasCodeBlocks) {
      return renderCodeBlocks(text);
    }

    // Use the helper function for regular text processing
    return processTextContentWithoutCodeBlocks(text);
  };

  // Function to extract images from content
  const extractImages = (
    text: string
  ): Array<{ src: string; index: number; length: number }> => {
    const images: Array<{ src: string; index: number; length: number }> = [];

    // Get both markdown images and regular image links
    const markdownImages = detectMarkdownImages(text);
    const regularLinks = detectLinks(text);

    // Combine and deduplicate by URL
    const allImageLinks = new Map<string, LinkInfo>();

    // Add markdown images first (they take priority)
    markdownImages.forEach((link) => {
      if (link.isImage) {
        allImageLinks.set(link.url, link);
      }
    });

    // Add regular links if not already present
    regularLinks.forEach((link) => {
      if (link.isImage && !allImageLinks.has(link.url)) {
        allImageLinks.set(link.url, link);
      }
    });

    // Add all images - we'll let the browser handle loading/errors
    // This ensures images show up immediately while status is being checked
    allImageLinks.forEach((link) => {
      images.push({
        src: link.url,
        index: link.index,
        length: link.length,
      });
    });

    // Sort by index to maintain order
    images.sort((a, b) => a.index - b.index);

    return images;
  };

  // Function to clean content for chart rendering
  const cleanContentForChart = (text: string, chartData: any): string => {
    // Remove the chart data from the text content
    let cleanedText = text;

    // Remove common chart-related text patterns
    const chartPatterns = [
      /Here is a simple .*? chart representation.*?\n/gi,
      /Based on the data provided.*?\n/gi,
      /The chart shows.*?\n/gi,
      /This visualization.*?\n/gi,
    ];

    chartPatterns.forEach((pattern) => {
      cleanedText = cleanedText.replace(pattern, "");
    });

    return cleanedText.trim();
  };

  // Function to extract chart data from message
  const extractChartDataFromMessage = (message: ApiMessage) => {
    // Check if message has explicit chart metadata
    if (message.metadata && Array.isArray(message.metadata)) {
      const chartMetadata = message.metadata.find(
        (item: any) => item && typeof item === "object" && item.type === "chart"
      );
      if (chartMetadata && chartMetadata.data) {
        return chartMetadata.data;
      }
    }

    // Try to parse chart data from text content
    const chartData = parseChartDataFromText(message.content || "");
    return chartData;
  };

  const chartDataToHtmlTable = (chartData: any): string => {
    if (
      !chartData ||
      !chartData.xAxis?.categories ||
      !Array.isArray(chartData.series) ||
      chartData.series.length === 0
    ) {
      return "";
    }
    const categories: string[] = chartData.xAxis.categories;
    const series = chartData.series as Array<{ name: string; data: number[] }>;
    // Header row: Category + each series name
    const categoryHeader =
      (chartData.xAxis as any)?.title ||
      (chartData.xAxisTitle as string) ||
      "Category";
    let html = '<table border="1">\n';
    html += "  <tr>\n";
    html += `    <th>${categoryHeader}</th>\n`;

    series.forEach((s, idx) => {
      const name = s.name || `Series ${idx + 1}`;
      html += `    <th>${name}</th>\n`;
    });

    html += "  </tr>\n";
    // Data rows
    categories.forEach((cat, rowIndex) => {
      html += "  <tr>\n";
      html += `    <td>${cat}</td>\n`;
      series.forEach((s) => {
        const value = Array.isArray(s.data) ? s.data[rowIndex] ?? "" : "";
        html += `    <td>${value}</td>\n`;
      });
      html += "  </tr>\n";
    });

    html += "</table>";
    return html;
  };

  // Stop TTs When Page is refresh

  const stopAllTTS = () => {
    // Azure
    if (azureTtsServiceRef.current) {
      try {
        azureTtsServiceRef.current.pause();
        azureTtsServiceRef.current.dispose();
      } catch (e) {
        console.error("Error stopping Azure TTS", e);
      }
      azureTtsServiceRef.current = null;
    }
    // Browser TTS
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setTtsState("idle");
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleBeforeUnload = () => {
      stopAllTTS();
    };
    const handlePageHide = () => {
      stopAllTTS();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, []);

  // Main render logic
  const renderContent = () => {
    // Use cleaned text (without the raw "Attached Files" + Base64 block)
    // If cleanText is empty but we have attachments, use empty string to avoid showing raw attachment text
    const textForRendering =
      attachments.length > 0 && !cleanText ? "" : cleanText || content;

    const images = extractImages(textForRendering);
    let chartData: any = extractChartDataFromMessage({
      ...message,
      content: textForRendering,
    } as ApiMessage);

    const renderAttachments = () => {
      // Combine attachments from parsed content and message.files array
      const allAttachments: Array<{
        fileName: string;
        mimeType?: string;
        sizeBytes?: number;
        dataUri?: string;
        url?: string;
      }> = [];

      console.log("🔍 [MessageContent] Full message object:", message);
      console.log("🔍 [MessageContent] message.files:", (message as any).files);
      console.log("🔍 [MessageContent] Parsed attachments from content:", attachments);
      
      // PRIORITY: Use message.files array if available (has URLs and correct metadata)
      // This is the source of truth from the API
      if ((message as any).files && Array.isArray((message as any)?.files) && (message as any).files.length > 0) {
        console.log(`🔍 [MessageContent] Processing ${(message as any).files.length} file(s) from message.files array`);
        (message as any).files.forEach((file: any, fileIndex: number) => {
          console.log(`🔍 [MessageContent] File ${fileIndex + 1}:`, {
            filename: file.filename,
            name: file.name,
            type: file.type,
            size: file.size,
            path: file.path,
            extension: file.extension,
            fullFileObject: file
          });
          
          const attachmentObj = {
            fileName: file.filename || file.name || "Unknown file",
            mimeType: file.type, // e.g., image/png, application/pdf, etc.
            sizeBytes: file.size,
            url: file.path, // URL from the file object - THIS IS CRITICAL FOR DOWNLOADS
            // For local files (object URLs), we keep the URL
            // For API files (Azure Blob URLs), we also use the URL
            dataUri: undefined, // Files from message.files array use URL, not dataUri
            _isLocalFile: file._isLocalFile, // Track if this is a local file for cleanup
          };
          
          console.log(`🔍 [MessageContent] Created attachment object ${fileIndex + 1}:`, attachmentObj);
          allAttachments.push(attachmentObj);
        });
      } else {
        console.log("🔍 [MessageContent] No files array found or not an array, using parsed content attachments");
        // Fallback: Add attachments from parsed content (for backward compatibility)
        // These might not have URLs, so downloads may not work
        if (attachments && attachments.length > 0) {
          console.log("🔍 [MessageContent] Adding parsed content attachments (may not have URLs):", attachments);
          allAttachments.push(...attachments);
        }
      }
      
      console.log("🔍 [MessageContent] Final allAttachments array:", allAttachments);
      console.log("🔍 [MessageContent] Each attachment has URL:", allAttachments.map(att => ({
        fileName: att.fileName,
        hasUrl: !!(att as any).url,
        url: (att as any).url
      })));
      
      if (allAttachments.length === 0) return null;

      return (
        <div
          key="attachments"
          className="mt-3 flex flex-col gap-3 items-start"
          data-debug="attachments"
        >
          {allAttachments.map((att, idx) => {
            const isImage = att.mimeType?.startsWith("image/");
            const sizeLabel =
              typeof att.sizeBytes === "number"
                ? `${(att.sizeBytes / 1024).toFixed(1)} KB`
                : undefined;

            // Determine image source: prefer dataUri, then url
            const imageSrc = att.dataUri || att.url;

            // Truncate filename if too long
            const displayFileName =
              att.fileName.length > 30
                ? `${att.fileName.substring(0, 27)}...`
                : att.fileName;
            console.log(`🔍 [MessageContent] Rendering attachment ${idx + 1}:`, {
              fileName: att.fileName,
              mimeType: att.mimeType,
              sizeBytes: att.sizeBytes,
              url: (att as any).url,
              dataUri: att.dataUri,
              fullAttachment: att
            });
            
            const isPdf = att.mimeType === "application/pdf";
            const hasUrl = !!(att as any).url;
            
            console.log(`🔍 [MessageContent] Attachment ${idx + 1} details:`, {
              isPdf,
              hasUrl,
              url: (att as any).url
            });
            
            // Handle click on card to open/view file in new tab (for viewing)
            const handleCardClick = (e: React.MouseEvent) => {
              // Don't open if clicking on the download button
              if ((e.target as HTMLElement).closest('button')) {
                return;
              }
              console.log(`🔍 [MessageContent] Card clicked for attachment ${idx + 1}:`, att);
              if (hasUrl) {
                console.log(`🔍 [MessageContent] Opening URL in new tab for viewing:`, (att as any).url);
                // Open PDFs and other files in new tab for viewing
                window.open((att as any).url, "_blank");
              } else if (att.dataUri) {
                console.log(`🔍 [MessageContent] Opening dataUri in new tab for viewing`);
                // Open data URI files in new tab for viewing
                window.open(att.dataUri, "_blank");
              } else {
                console.warn(`🔍 [MessageContent] No URL or dataUri available for attachment ${idx + 1}`);
              }
            };
            
            return (
              <div
                key={`${att.fileName}-${idx}`}
                className={`w-[300px] bg-white dark:bg-gray-800 rounded-lg overflow-hidden flex flex-col shadow-sm ${
                  hasUrl || att.dataUri ? "cursor-pointer hover:shadow-md transition-shadow" : ""
                }`}
                style={{ height: "380px" }}
                onClick={hasUrl || att.dataUri ? handleCardClick : undefined}
                role={hasUrl || att.dataUri ? "button" : undefined}
                tabIndex={hasUrl || att.dataUri ? 0 : undefined}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && (hasUrl || att.dataUri)) {
                    e.preventDefault();
                    handleCardClick(e as any);
                  }
                }}
              >
                {/* Preview area - takes up 70-80% of the card */}
                <div
                  className="flex-1 flex items-center justify-center bg-white dark:bg-gray-800"
                  style={{ minHeight: "280px" }}
                >
                  {isImage && imageSrc ? (
                    <img
                      src={imageSrc}
                      alt={att.fileName}
                      className="max-w-full max-h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  ) : isPdf ? (
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="w-12 h-12 opacity-70 text-red-500" />
                      <span className="text-xs text-gray-500 dark:text-gray-400">PDF Document</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="w-12 h-12 opacity-70 text-gray-400" />
                      <span className="text-xs text-gray-500 dark:text-gray-400">File</span>
                    </div>
                  )}
                </div>
                {/* Light blue info bar at bottom */}
                <div className="bg-blue-50 dark:bg-blue-900/30 px-3 py-2.5 flex items-center gap-2 rounded-b-lg">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold  text-gray-900 dark:text-gray-100 truncate">
                      {displayFileName}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                      {att.mimeType || "Unknown type"}
                      {sizeLabel ? ` - ${sizeLabel}` : null}
                    </div>
                  </div>
                  {/* Download button */}
                  <button
                    className="p-1.5 rounded hover:bg-blue-100 dark:hover:bg-blue-800/50 transition-colors flex-shrink-0"
                    title="Download"
                    onClick={(e) => {
                      e.stopPropagation();
                      console.log(`🔍 [MessageContent] Download button clicked for attachment ${idx + 1}:`, att);
                      handleAttachmentDownload(att);
                    }}
                  >
                    <Download className="w-4 h-4 text-gray-700 dark:text-gray-300" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      );
    };

    // 🔹 Chart branch
    if (chartData) {
      const cleanedContent = cleanContentForChart(textForRendering, chartData);
      const chartHtml = chartDataToHtmlTable(chartData);
      return (
        <div className="space-y-3">
          {/* Render cleaned text content */}
          {cleanedContent && (
            <div className="space-y-1">{processContent(cleanedContent)}</div>
          )}

          {/* Switch: Chart <-> Table */}
          <div className="flex items-center justify-start gap-2">
            <span className="text-md text-muted-foreground">
              {showChartAsTable ? "Chart view" : "Table view"}
            </span>
            <Switch
              checked={showChartAsTable}
              onCheckedChange={(checked) => setShowChartAsTable(checked)}
            />
          </div>
          {/* Render chart OR HTML table generated from chartData */}
          <div
            className={showChartAsTable ? "html-content" : "chart-content"}
            style={{ width: "100%", maxWidth: "100%" }}
          >
            {showChartAsTable && chartHtml ? (
              processHtmlContent(chartHtml)
            ) : (
              <ChartRenderer
                chartData={chartData}
                className="w-full"
                compact={true}
              />
            )}
          </div>
          {/* Attachments under chart (like ChatGPT) */}
          {renderAttachments()}
        </div>
      );
    }

    // 🔹 No chart
    if (images.length === 0) {
      // No images or charts, just render formatted text + attachments
      return (
        <div className="space-y-2">
          <div className="space-y-1">{processContent(textForRendering)}</div>
          {renderAttachments()}
        </div>
      );
    }

    // 🔹 Has images, render with images and text
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;

    images.forEach((image, i) => {
      if (image.index > lastIndex) {
        const textBefore = textForRendering.slice(lastIndex, image.index);
        if (textBefore.trim()) {
          parts.push(
            <div key={`text-${i}`} className="mb-2">
              {processContent(textBefore)}
            </div>
          );
        }
      }

      parts.push(
        <div key={`image-${i}`} className="my-3">
          <img
            src={image.src}
            alt="Content image"
            className="!max-w-[300px] !min-w-[300px] h-auto rounded-lg shadow-sm border border-gray-200 dark:border-gray-700"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = "none";
            }}
          />
        </div>
      );

      lastIndex = image.index + image.length;
    });

    if (lastIndex < textForRendering.length) {
      const remainingText = textForRendering.slice(lastIndex);
      if (remainingText.trim()) {
        parts.push(<div key="text-final">{processContent(remainingText)}</div>);
      }
    }

    // Attachments at the bottom of the message (after text + images)
    const attachmentsNode = renderAttachments();
    if (attachmentsNode) {
      parts.push(attachmentsNode);
    }

    return parts;
  };

  const ttsTooltip =
    ttsState === "idle"
      ? "Start audio"
      : ttsState === "playing"
      ? "Pause audio"
      : "Resume audio";

  // Download handler for PDF and Excel
  const handleDownload = async (type: "pdf" | "excel") => {
    if (!message.id) {
      toast.error("Message ID not available");
      return;
    }
    setDownloadFile((prev) => ({
      ...prev,
      [type]: true,
    }));
    try {
      const url = `/message/${message.id}/download/${type}`;
      // Use the appropriate axios instance based on isExternal
      const axiosInstance = isExternal
        ? axios.create({
            baseURL: API_CONFIG.BASE_URL,
            timeout: API_CONFIG.TIMEOUT,
            headers: {
              "ngrok-skip-browser-warning": "true",
              ...(username ? { "x-user-email": username } : {}),
            },
          })
        : BaseService;
      // Make the API call with responseType: 'blob' to handle binary data
      const response = await axiosInstance.get(url, {
        responseType: "blob",
      });
      // Create a blob from the response
      const blob = new Blob([response.data], {
        type:
          type === "pdf"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      // Create a download link
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `message_${message.id}.${
        type === "pdf" ? "pdf" : "xlsx"
      }`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      toast.success(`${type.toUpperCase()} downloaded successfully`);
    } catch (error: any) {
      console.error(`Error downloading ${type}:`, error);
      toast.error(`Failed to download ${type.toUpperCase()}`);
    } finally {
      setDownloadFile((prev) => ({
        ...prev,
        [type]: false,
      }));
    }
  };

  return (
    <div className="message-content min-w-0 relative group">
      <div>{renderContent()}</div>
      {!isOutgoing(message) && ttsText && (
        <div
          className="
              mt-2 flex items-center gap-2 
              opacity-0 group-hover:opacity-100 
              transition-all duration-200 ease-in-out
            "
        >
          <button
            type="button"
            onClick={() => handleDownload("excel")}
            title="Download Excel"
            className={getIconButtonClass(isLight)}
          >
            {downloadFile.excel ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <img
                src={getExcelFileLogo(isLight ? "light" : "dark")}
                alt="Download Excel"
                className="w-4 h-4"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleDownload("pdf")}
            title="Download PDF"
            className={getIconButtonClass(isLight)}
          >
            {downloadFile.pdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <img
                src={getPdfFileLogo(isLight ? "light" : "dark")}
                alt="Download PDF"
                className="w-4 h-4"
              />
            )}
          </button>
          <button
            type="button"
            onClick={handleToggleSpeak}
            title={ttsTooltip}
            aria-label={ttsTooltip}
            className={getIconButtonClass(isLight)}
          >
            <img
              src={
                ttsState === "playing"
                  ? getTtsPauseIcon(isLight ? "light" : "dark")
                  : getTtsIcon(isLight ? "light" : "dark")
              }
              alt="TTS Icon"
              className="w-4 h-4"
            />
          </button>
          <WorkflowLogsButton
            conversationId={selectedConversation?.id}
            messageId={message?.id}
            isUserMessage={isUserMessage}
          />
        </div>
      )}
    </div>
  );
};

export default MessageContent;
