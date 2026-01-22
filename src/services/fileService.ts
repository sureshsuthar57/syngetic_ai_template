import { useApiService } from "./useApiService";
import { useMemo } from "react";

// Interface for API response file - EXACTLY as used in FileManager
export interface ApiFile {
  id: string;
  name: string;
  description: string;
  preview: string;
  searchable: boolean;
  always_on: boolean;
}

// Interface for file details API response - EXACTLY as used in FileManager
export interface FileDetails {
  id: string;
  name: string;
  description: string;
  contents: string;
  searchable: boolean;
  always_on: boolean;
  type: string;
  agent_id: string;
  _ts: number;

  // 🔥 Newly detected properties (optional)
  file_count?: number;
  total_file_size?: number;

  // Files list returned from backend
  files?: {
    filename: string;
    extension?: string;
    path: string;
    size: number;
    type: string;
    uploaded_at?: string;
  }[];

  // Signed URLs for downloads
  signed_urls?: {
    filename: string;
    signed_url: string;
  }[];

  // System metadata (optional)
  _rid?: string;
  _etag?: string;
  _self?: string;
  _attachments?: string;
}

// Interface for file structure - EXACTLY as used in FileManager
export interface FileItem {
  id: string;
  name: string;
  description: string;
  preview: string;
  searchable: boolean;
  always_on: boolean;
  icon: React.ReactNode;
}
export type SelectedFileItem = File | { filename: string; signed_url: string }; // stored file
// Interface for file form - EXACTLY as used in FileManager
export interface FileForm {
  name: string;
  description: string;
  contents: string;
  searchable: boolean;
  always_on: boolean;
  selectedFiles: SelectedFileItem[]; // <-- Correct type
}

// File API service - using the EXACT same structure and endpoints
export const useFileService = () => {
  const { get, post, put, delete: deleteRequest } = useApiService();

  const fileService = useMemo(
    () => ({
      // Get all files for an agent - EXACT same endpoint and response
      async getAgentFiles(agentId: string): Promise<ApiFile[]> {
        try {
          const response = await get<ApiFile[]>(`/agent/${agentId}/files`);
          return response.data;
        } catch (error) {
          console.error("Error fetching agent files:", error);
          throw error;
        }
      },

      // Get file details including content - EXACT same endpoint and response
      async getFileDetails(
        agentId: string,
        fileId: string
      ): Promise<FileDetails> {
        try {
          const response = await get<FileDetails>(
            `/agent/${agentId}/file/${fileId}`
          );
          return response.data;
        } catch (error) {
          console.error("Error fetching file details:", error);
          throw error;
        }
      },

      // Create a new file - EXACT same endpoint and request structure
      async createFile(agentId: string, fileData: FileForm): Promise<void> {
        try {
          const formData = new FormData();
          formData.append("name", fileData?.name || "");
          formData.append("description", fileData?.description || "");
          formData.append("contents", fileData?.contents || "");
          formData.append("always_on", String(fileData?.always_on ?? false));
          formData.append("searchable", String(fileData?.searchable ?? false));
          if (fileData?.selectedFiles?.length) {
            // 🔥 Append the full array in ONE key
            fileData.selectedFiles.forEach((file: any) => {
              formData.append("attachments", file);
            });
          }
          await post(`/agent/${agentId}/file`, formData);
        } catch (error) {
          console.error("Error creating file:", error);
          throw error;
        }
      },

      // Update an existing file - EXACT same endpoint and request structure
      async updateFile(
        agentId: string,
        fileId: string,
        fileData: FileForm
      ): Promise<void> {
        try {
          const formData = new FormData();
          formData.append("id", fileId);
          formData.append("name", fileData?.name || "");
          formData.append("description", fileData?.description || "");
          formData.append("contents", fileData?.contents || "");
          formData.append("always_on", String(fileData?.always_on ?? false));
          formData.append("searchable", String(fileData?.searchable ?? false));
          console.log(fileData?.selectedFiles, "Verify Selected Files from Update");
          // Append new files (if any)
          if (fileData?.selectedFiles?.length) {
            // 🔥 Append the full array in ONE key
            fileData.selectedFiles.forEach((file: any) => {
              formData.append("attachments", file);
            });
          }

          await put(`/agent/${agentId}/file`, formData);
        } catch (error) {
          console.error("Error updating file:", error);
          throw error;
        }
      },

      // Delete a file - EXACT same endpoint and request structure
      async deleteFile(agentId: string, fileId: string): Promise<void> {
        try {
          await deleteRequest(`/agent/${agentId}/file/${fileId}`);
        } catch (error) {
          console.error("Error deleting file:", error);
          throw error;
        }
      },
    }),
    [get, post, put, deleteRequest]
  );

  return fileService;
};
