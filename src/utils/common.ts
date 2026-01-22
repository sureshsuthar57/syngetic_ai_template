import { ParsedAttachment } from "@/hooks/undoRedo/types";
import { cn } from "@/lib/utils";

export const lineThickness = [
  { label: "Minimal (0.3px)", key: null, px: "0.5" },
  { label: "1x (1.0px)", key: "1x", px: "1" },
  { label: "2x (2.0px)", key: "2x", px: "1.5" },
  { label: "3x (2.5px)", key: "3x", px: "2" },
  { label: "4x (3.0px)", key: "4x", px: "2.5" },
  { label: "5x (4.0px)", key: "5x", px: "3" },
];

export const stripTextForTTS = (text: string): string => {
  if (!text) return "";
  let cleaned = text;
  // 1) Remove code blocks ```...```
  cleaned = cleaned.replace(/```[\s\S]*?```/g, " ");
  // 2) Remove inline code `...`
  cleaned = cleaned.replace(/`[^`]+`/g, " ");
  // 3) Remove markdown images: ![alt](url)
  cleaned = cleaned.replace(/!\[[^\]]*?\]\([^)]+\)/g, " ");
  // 4) Links [text](url) → keep just "text"
  cleaned = cleaned.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
  // 5) Strip HTML tags (tables, etc.)
  cleaned = cleaned.replace(/<[^>]+>/g, " ");
  // 6) Remove markdown headings (# Title)
  cleaned = cleaned.replace(/^\s*#{1,6}\s+/gm, "");
  // 7) Remove list markers (-, *, +, 1., 2., etc. at line start)
  cleaned = cleaned.replace(/^\s*([-*+]\s+|\d+\.\s+)/gm, "");
  // 8) Remove common markdown formatting chars: *, _, ~
  cleaned = cleaned.replace(/[*_~]/g, "");
  // 9) Collapse multiple special characters into a single space
  cleaned = cleaned.replace(/[^\w\s.,!?%₹€$:-]+/g, " ");
  // 10) Collapse extra whitespace/newlines
  cleaned = cleaned.replace(/\s+/g, " ").trim();
  return cleaned;
};

export const getDynamicNodeWidth = (data: any) => {
  if (!data?.pinMappings) return 140;

  const triggerPins = data.pinMappings?.trigger_pins ?? [];
  const inputPins = data.pinMappings?.input_pins ?? [];
  const nextPins = data.pinMappings?.next_pins ?? [];
  const outputPins = data.pinMappings?.output_pins ?? [];

  // Left side labels
  const leftLabels = [...triggerPins, ...inputPins].map((p) => p.name || "");

  // Right side labels
  const rightLabels = [...nextPins, ...outputPins].map((p) => p.name || "");

  // Longest width calculation
  const longestPair = Math.max(
    data?.label?.length || 0, // include title also
    ...leftLabels.map(
      (l, i) => (l?.length || 0) + (rightLabels[i]?.length || 0)
    )
  );

  const BASE_WIDTH = 140;
  const MAX_WIDTH = 320;

  return Math.min(MAX_WIDTH, Math.max(BASE_WIDTH, longestPair * 6 + 25));
};

// Helper to parse numeric values from strings like "21,300,000", "0.94%", "$3.07T"
const parseNumericCell = (value: string): number | null => {
  const cleaned = value.replace(/[^0-9.\-]/g, "");
  if (!cleaned) return null;

  const num = parseFloat(cleaned);
  if (isNaN(num)) return null;

  return num;
};

// Convert first <table> in HTML string into ChartData
export const htmlTableToChartData = (html: string): any => {
  if (typeof window === "undefined") return null;

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const table = doc.querySelector("table");
  if (!table) return null;

  const rows = Array.from(table.querySelectorAll("tr"));
  if (rows.length < 2) return null;

  const headerCells = Array.from(rows[0].querySelectorAll("th, td")).map(
    (cell) => cell.textContent?.trim() ?? ""
  );

  if (!headerCells.length) return null;

  // First, extract all data rows to check for unique columns
  const allDataRows: string[][] = [];
  for (let i = 1; i < rows.length; i++) {
    const cells = Array.from(rows[i].querySelectorAll("td, th"));
    if (!cells.length) continue;
    const rowData = cells.map((cell) => cell.textContent?.trim() ?? "");
    allDataRows.push(rowData);
  }

  // Helper function to check if a column has unique values
  const isColumnUnique = (columnIndex: number): boolean => {
    if (columnIndex >= headerCells.length) return false;
    const values = allDataRows.map((row) => row[columnIndex] || "").filter((v) => v !== "");
    const uniqueValues = new Set(values);
    return uniqueValues.size === values.length && values.length > 0;
  };

  // Find category column: prefer column with "code" in name that has unique values
  // Otherwise, find first column with unique values
  let categoryIndex = 0;
  let foundCodeColumn = false;

  // First, check for columns with "code" in the name
  for (let idx = 0; idx < headerCells.length; idx++) {
    const headerLower = headerCells[idx].toLowerCase();
    if (headerLower.includes("code") && isColumnUnique(idx)) {
      categoryIndex = idx;
      foundCodeColumn = true;
      break;
    }
  }

  // If no "code" column found, find first column with unique values
  if (!foundCodeColumn) {
    for (let idx = 0; idx < headerCells.length; idx++) {
      if (isColumnUnique(idx)) {
        categoryIndex = idx;
        break;
      }
    }
  }

  const categories: string[] = [];
  const seriesMap: Record<
    number,
    {
      name: string;
      data: number[];
    }
  > = {};

  // Data rows
  const details: Record<string, string | number>[] = [];

  for (let i = 0; i < allDataRows.length; i++) {
    const cells = allDataRows[i];
    if (!cells.length) continue;

    const category = cells[categoryIndex] || `Row ${i + 1}`;
    categories.push(category);

    const rowDetail: Record<string, string | number> = {};
    cells.forEach((cell, idx) => {
      const header = headerCells[idx] || `Col ${idx}`;
      rowDetail[header] = cell || "";
    });
    details.push(rowDetail);

    cells.forEach((cell, idx) => {
      if (idx === categoryIndex) return;

      const headerName = headerCells[idx] || `Series ${idx + 1}`;
      const raw = cell || "";
      const numeric = parseNumericCell(raw);
      if (numeric == null) return;

      if (!seriesMap[idx]) {
        seriesMap[idx] = {
          name: headerName,
          data: [],
        };
      }

      seriesMap[idx].data.push(numeric);
    });
  }

  let series = Object.values(seriesMap);
  if (!series.length) return null;

  // Heuristic to find the "primary" metric to chart (e.g. Return %)
  // This prevents plotting "Amount Invested" (millions) next to "Return %" (small number)
  const primarySeries = series.find((s) => {
    const name = s.name.toLowerCase();
    return (
      name.includes("return") ||
      name.includes("%") ||
      name.includes("performance") ||
      name.includes("growth") ||
      name.includes("irr")
    );
  });

  // If a primary series is found (like Return %), use ONLY that one.
  // Otherwise, if we have many series, try to pick the most relevant one (e.g. Market Value or Gain/Loss)
  if (primarySeries) {
    series = [primarySeries];
  } else if (series.length > 3) {
    // Too many columns, pick "Market Value", "Value", "Total", or just the last numeric column (often the result)
    const fallbackSeries =
      series.find((s) => {
        const name = s.name.toLowerCase();
        return (
          name.includes("market value") ||
          name.includes("total") ||
          name.includes("gain") ||
          name.includes("loss")
        );
      }) || series[series.length - 1]; // Default to last column if no keywords match

    series = [fallbackSeries];
  }

  const chartData: ChartData = {
    type: "column",
    title: {
      text: series.length === 1 ? series[0].name : "Table chart",
      align: "left",
    },
    xAxis: {
      categories,
      title: headerCells[categoryIndex] || "",
    },
    yAxis: {
      title: {
        text: series.length === 1 ? series[0].name : "",
      },
    },
    series,
    details, // Add full row details for tooltip
    plotOptions: {
      column: {
        stacking: undefined, // Disable stacking for single series or when auto-selecting
      },
    },
  };

  return chartData;
};

export interface SignedFileInfo {
  filename: string;
  signed_url: string;
}

export const downloadSignedUrlsAsFiles = async (
  signedUrls: SignedFileInfo[] = []
): Promise<File[]> => {
  if (!signedUrls.length) return [];

  return Promise.all(
    signedUrls.map(async ({ filename, signed_url }) => {
      const res = await fetch(signed_url);

      if (!res.ok) {
        throw new Error(`Failed to download file: ${filename}`);
      }

      const blob = await res.blob();

      // In-memory File, not stored on disk
      return new File([blob], filename, { type: blob.type });
    })
  );
};

export function isOutgoing(message: any): boolean {
  if (!message) return false;

  return (
    message.role === "user" ||
    message.sender === "me" ||
    message.isOwn === true ||
    message.from === "user"
  );
}

export const allowedExtensions = [
  "pdf",
  "jpg",
  "jpeg",
  "png",
  "gif",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "csv",
];

export const parseAttachmentsFromContent = (
  text: string
): { cleanText: string; attachments: ParsedAttachment[] } => {
  if (!text) {
    return { cleanText: "", attachments: [] };
  }

  // Helper function to remove Base64 Data URIs from text
  const removeBase64DataUris = (text: string): string => {
    // Match Base64 Data URIs with "Base64 Data URI:" prefix
    // Base64 strings are continuous without whitespace, but can be very long
    const base64WithPrefixRegex = /Base64 Data URI:\s*data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/gi;
    
    // Match standalone Base64 Data URIs without the prefix
    // This matches the full Base64 string (which can be hundreds of characters)
    const standaloneBase64Regex = /data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g;
    
    let cleaned = text;
    // Remove Base64 with prefix first (including any surrounding whitespace/newlines)
    cleaned = cleaned.replace(base64WithPrefixRegex, '');
    // Then remove standalone Base64 Data URIs
    cleaned = cleaned.replace(standaloneBase64Regex, '');
    
    // Clean up any extra whitespace that might be left (multiple newlines, etc.)
    cleaned = cleaned.replace(/\n\s*\n\s*\n/g, '\n\n'); // Replace 3+ newlines with 2
    cleaned = cleaned.trim();
    
    return cleaned;
  };

  const attachedIndex = text.indexOf("Attached Files:");
  if (attachedIndex === -1) {
    // No attachment section at all, but still remove Base64 Data URIs from text
    const cleanedText = removeBase64DataUris(text);
    return { cleanText: cleanedText, attachments: [] };
  }

  // Everything before "Attached Files:" is the user message
  let cleanText = text.slice(0, attachedIndex).trim();
  // Remove any Base64 Data URIs from the clean text
  cleanText = removeBase64DataUris(cleanText).trim();
  const attachmentsText = text.slice(attachedIndex);

  const attachments: ParsedAttachment[] = [];

  // 1) PDF / generic binary files
  //
  // Example:
  // File: message_message_48c44eb0-cbdf-4355-a8a3-61ecf6e49032.pdf (application/pdf, 1922 bytes) - [Binary file content]
  // File: message_message_cd154546-8571-470d-9c52-33be7a50fa85 (1).pdf (application/pdf, 1685690 bytes) - [Binary file content]
  // Note: Filename can contain parentheses and spaces, so we need to match more carefully
  // The pattern: File: <filename> (<mimeType>, <size> bytes) - [Binary file content]
  // Strategy: Match everything up to the LAST " (" followed by a mime type pattern
  // Use greedy match (.+) to capture full filename, then look for mime type pattern
  const pdfRegexFull =
    /File:\s*(.+?)\s+\(([a-z]+\/[a-z0-9.+-]+),\s*([\d,]+)\s*bytes\)\s*-\s*\[Binary file content\]/g;

  // Extract all parts at once
  // For filenames with parentheses, we need to find the LAST occurrence of " (" followed by mime type
  // Strategy: Split by the mime type pattern and reconstruct
  let match: RegExpExecArray | null;
  pdfRegexFull.lastIndex = 0; // Reset regex
  
  // First, find all matches
  const matches: RegExpExecArray[] = [];
  while ((match = pdfRegexFull.exec(attachmentsText)) !== null) {
    matches.push(match);
  }
  
  // Process each match, handling filenames with parentheses
  for (const match of matches) {
    const fullMatch = match[0];
    const mimeType = match[2].trim(); // e.g. application/pdf
    const sizeBytes = Number(match[3].replace(/,/g, ""));
    
    // Find the position of " (mimeType" in the full match
    // This is where the filename ends
    const mimeTypePattern = ` (${mimeType}`;
    const mimeTypePos = fullMatch.indexOf(mimeTypePattern);
    
    if (mimeTypePos > 0) {
      // Extract filename: everything after "File: " and before " (mimeType"
      const fileName = fullMatch.substring(5, mimeTypePos).trim(); // 5 = length of "File:"
      
      console.log("🔍 [parseAttachmentsFromContent] Parsed PDF attachment:", {
        fileName,
        mimeType,
        sizeBytes,
        fullMatch: match[0]
      });
      
      attachments.push({
        fileName,
        mimeType,
        sizeBytes,
        // no dataUri for PDFs (server handles download)
      });
    } else {
      // Fallback: use the first capture group (may be incorrect for files with parentheses)
      console.warn("🔍 [parseAttachmentsFromContent] Could not parse filename correctly, using fallback");
      attachments.push({
        fileName: match[1].trim(),
        mimeType,
        sizeBytes,
      });
    }
  }

  // 2) Image files with a Base64 Data URI
  //
  // Example:
  // File: 01 align center.png
  // [Image: image/png, 424 bytes]
  // Base64 Data URI: data:image/png;base64,....
  // Handles both same-line and new-line Base64 data URIs
  // Base64 data URIs are continuous strings without whitespace
  // Match pattern: File name, Image metadata, then Base64 Data URI (on same line or new line)
  // The data URI may be on the same line as "Base64 Data URI:" or on the next line
  const imagePatternSameLine = /File:\s*(.+?)\s*\n\[Image:\s*([^,]+),\s*([\d,]+)\s*bytes\]\s*\nBase64 Data URI:\s*(data:image\/[^;]+;base64,[A-Za-z0-9+/=]+)/g;
  
  const imagePatternNewLine = /File:\s*(.+?)\s*\n\[Image:\s*([^,]+),\s*([\d,]+)\s*bytes\]\s*\nBase64 Data URI:\s*\n\s*(data:image\/[^;]+;base64,[A-Za-z0-9+/=]+)/g;

  // Try same-line pattern first
  while ((match = imagePatternSameLine.exec(attachmentsText)) !== null) {
    const dataUri = match[4].trim();
    
    // Validate that we have a proper data URI
    if (!dataUri.startsWith('data:image/') || !dataUri.includes(';base64,')) {
      continue;
    }
    
    // Check if this attachment was already added
    const existing = attachments.find(a => a.fileName === match[1].trim());
    if (!existing || !existing.dataUri) {
      if (existing) {
        existing.dataUri = dataUri;
      } else {
        attachments.push({
          fileName: match[1].trim(),
          mimeType: match[2].trim(), // e.g. image/png
          sizeBytes: Number(match[3].replace(/,/g, "")),
          dataUri: dataUri, // data:image/png;base64,...
        });
      }
    }
  }
  
  // Reset regex lastIndex and try new-line pattern
  imagePatternSameLine.lastIndex = 0;
  
  // Try new-line pattern (only if we haven't found attachments yet or some are missing dataUri)
  if (attachments.length === 0 || attachments.some(a => !a.dataUri)) {
    while ((match = imagePatternNewLine.exec(attachmentsText)) !== null) {
      const dataUri = match[4].trim();
      
      // Validate that we have a proper data URI
      if (!dataUri.startsWith('data:image/') || !dataUri.includes(';base64,')) {
        continue;
      }
      
      // Check if this attachment was already added
      const existing = attachments.find(a => a.fileName === match[1].trim());
      if (!existing || !existing.dataUri) {
        if (existing) {
          existing.dataUri = dataUri;
        } else {
          attachments.push({
            fileName: match[1].trim(),
            mimeType: match[2].trim(),
            sizeBytes: Number(match[3].replace(/,/g, "")),
            dataUri: dataUri,
          });
        }
      }
    }
  }

  // If for some reason nothing was parsed, fall back to original text (but still remove Base64)
  if (attachments.length === 0) {
    const cleanedText = removeBase64DataUris(text);
    return { cleanText: cleanedText, attachments: [] };
  }

  return {
    cleanText: cleanText || removeBase64DataUris(text),
    attachments,
  };
};

export const getIconButtonClass = (isLight: boolean, extra?: string) => {
  return cn(
    "flex items-center justify-center h-8 w-8 p-0 rounded-full workflow-btn-hover",
    "shadow-lg border transition-all",
    isLight
      ? "bg-white border-gray-200 hover:bg-gray-100 text-gray-600 hover:text-gray-800"
      : "bg-slate-800 border-slate-600 hover:bg-slate-700 text-slate-300 hover:text-slate-100",
    extra // optional spacing for overrides
  );
};

export const handleAttachmentDownload = async (att: any) => {
  console.log("🔍 [handleAttachmentDownload] Called with attachment:", att);
  console.log("🔍 [handleAttachmentDownload] Attachment properties:", {
    fileName: att.fileName,
    mimeType: att.mimeType,
    sizeBytes: att.sizeBytes,
    url: (att as any).url,
    dataUri: att.dataUri,
    hasUrl: !!(att as any).url,
    hasDataUri: !!att.dataUri
  });
  
  // Prefer dataUri if you have it
  if (att.dataUri) {
    console.log("🔍 [handleAttachmentDownload] Using dataUri for download");
    const link = document.createElement("a");
    link.href = att.dataUri;
    link.download = att.fileName || "download";
    document.body.appendChild(link);
    link.click();
    link.remove();
    console.log("🔍 [handleAttachmentDownload] DataUri download initiated");
    return;
  }

  // Handle URL (external file - e.g., Azure Blob Storage, or local object URLs)
  if ((att as any).url) {
    const url = (att as any).url as string;
    console.log("🔍 [handleAttachmentDownload] URL found:", url);
    console.log("🔍 [handleAttachmentDownload] URL type:", typeof url);
    console.log("🔍 [handleAttachmentDownload] URL length:", url?.length);
    console.log("🔍 [handleAttachmentDownload] Is Azure Blob URL:", url.includes("blob.core.windows.net"));
    console.log("🔍 [handleAttachmentDownload] Is Object URL (blob:):", url.startsWith("blob:"));
    console.log("🔍 [handleAttachmentDownload] Has query params:", url.includes("?") || url.includes("&"));
    
    // For local object URLs (blob: URLs), use direct download
    if (url.startsWith("blob:")) {
      console.log("🔍 [handleAttachmentDownload] Attempting direct download for object URL (local file)");
      try {
        const link = document.createElement("a");
        link.href = url;
        link.download = att.fileName || "download";
        document.body.appendChild(link);
        link.click();
        link.remove();
        console.log("🔍 [handleAttachmentDownload] Object URL download link clicked");
        return;
      } catch (error) {
        console.error("🔍 [handleAttachmentDownload] Object URL download failed:", error);
      }
    }
    
    // For Azure Blob Storage URLs or signed URLs, try direct download first
    // This works better for files that might have CORS restrictions
    if (url.includes("blob.core.windows.net") || url.includes("?") || url.includes("&")) {
      console.log("🔍 [handleAttachmentDownload] Attempting direct download (Azure Blob or signed URL)");
      try {
        // Try direct download with download attribute (works for signed URLs)
        // NOTE: Do NOT use target="_blank" for downloads - that opens in new tab instead of downloading
        const link = document.createElement("a");
        link.href = url;
        link.download = att.fileName || "download";
        // No target="_blank" - we want to download, not open in new tab
        console.log("🔍 [handleAttachmentDownload] Created link element:", {
          href: link.href,
          download: link.download
        });
        document.body.appendChild(link);
        link.click();
        link.remove();
        console.log("🔍 [handleAttachmentDownload] Direct download link clicked");
        return;
      } catch (error) {
        console.error("🔍 [handleAttachmentDownload] Direct download failed:", error);
        console.warn("🔍 [handleAttachmentDownload] Direct download failed, trying fetch:", error);
      }
    }
    
    // Fallback: Fetch as blob (for CORS-enabled URLs)
    console.log("🔍 [handleAttachmentDownload] Attempting fetch as blob");
    try {
      console.log("🔍 [handleAttachmentDownload] Fetching URL:", url);
      const response = await fetch(url, {
        method: "GET",
        mode: "cors",
        cache: "no-cache",
      });
      
      console.log("🔍 [handleAttachmentDownload] Fetch response:", {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries())
      });
      
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`);
      }
      
      const blob = await response.blob();
      console.log("🔍 [handleAttachmentDownload] Blob created:", {
        size: blob.size,
        type: blob.type
      });
      
      const blobUrl = URL.createObjectURL(blob);
      console.log("🔍 [handleAttachmentDownload] Blob URL created:", blobUrl);
      
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = att.fileName || "download";
      console.log("🔍 [handleAttachmentDownload] Created blob download link:", {
        href: link.href,
        download: link.download
      });
      document.body.appendChild(link);
      link.click();
      link.remove();
      console.log("🔍 [handleAttachmentDownload] Blob download link clicked");
      
      // Clean up the blob URL after a short delay
      setTimeout(() => {
        URL.revokeObjectURL(blobUrl);
        console.log("🔍 [handleAttachmentDownload] Blob URL revoked");
      }, 100);
    } catch (error) {
      console.error("🔍 [handleAttachmentDownload] Fetch error:", error);
      console.error("🔍 [handleAttachmentDownload] Error details:", {
        message: (error as Error).message,
        stack: (error as Error).stack,
        name: (error as Error).name
      });
      // Final fallback: open URL in new tab (user can manually download)
      console.log("🔍 [handleAttachmentDownload] Opening URL in new tab as fallback");
      window.open(url, "_blank");
    }
  } else {
    console.error("🔍 [handleAttachmentDownload] No URL or dataUri found in attachment:", att);
  }
};

/**
 * Formats File objects into the attachment content string format
 * that can be parsed by parseAttachmentsFromContent
 */
export const formatAttachmentsForContent = async (
  files: File[],
  messageText: string = ""
): Promise<string> => {
  if (!files || files.length === 0) {
    return messageText;
  }

  const attachmentParts: string[] = [];

  for (const file of files) {
    const isImage = file.type.startsWith("image/");
    const sizeBytes = file.size;

    if (isImage) {
      // Convert image to data URI
      try {
        const dataUri = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        attachmentParts.push(
          `File: ${file.name}\n[Image: ${file.type}, ${sizeBytes} bytes]\nBase64 Data URI:\n${dataUri}`
        );
      } catch (error) {
        console.error("Error converting image to data URI:", error);
        // Fallback to binary format
        attachmentParts.push(
          `File: ${file.name} (${file.type}, ${sizeBytes} bytes) - [Binary file content]`
        );
      }
    } else {
      // Non-image files use binary format
      attachmentParts.push(
        `File: ${file.name} (${file.type}, ${sizeBytes} bytes) - [Binary file content]`
      );
    }
  }

  const attachmentsSection = `Attached Files:\n${attachmentParts.join("\n\n")}`;
  return messageText
    ? `${messageText}\n\n${attachmentsSection}`
    : attachmentsSection;
};