import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  FolderOpen,
  Trash2,
  Download,
  Eye,
  Edit,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileArchive,
  FileCode,
  AlertTriangle,
  X,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast.ts";
import { useAuth } from "@/hooks/useAuth.ts";
import {
  useFileService,
  ApiFile,
  FileDetails,
  FileItem,
  FileForm,
} from "@/services/fileService";
import {
  downloadSignedUrlsAsFiles,
  restoreFilesFromSignedUrls,
} from "@/utils/common";

interface FileManagerProps {
  agentId: string;
}

// Using types from fileService

const FileManager = ({ agentId }: FileManagerProps) => {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [isAddEditDialogOpen, setIsAddEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileDetails | null>(null);
  const [editingFile, setEditingFile] = useState<FileDetails | null>(null);
  const [fileToDelete, setFileToDelete] = useState<FileItem | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileForm, setFileForm] = useState<FileForm>({
    name: "",
    description: "",
    contents: "",
    searchable: false,
    always_on: false,
    selectedFiles: [],
  });

  // store removed stored files so user can revert before save
  const [removedStoredFiles, setRemovedStoredFiles] = useState<any[]>([]);

  const { user } = useAuth();
  const { toast } = useToast();
  const fileService = useFileService();

  console.log(selectedFile, "Verify Selected File");

  // Function to get file icon based on type
  const getFileIcon = (fileName: string): React.ReactNode => {
    const extension = fileName.split(".").pop()?.toLowerCase();

    if (extension === "pdf")
      return <FileText className="w-5 h-5 text-red-500" />;
    if (extension === "doc" || extension === "docx")
      return <FileText className="w-5 h-5 text-blue-600" />;
    if (extension === "xls" || extension === "xlsx")
      return <FileText className="w-5 h-5 text-green-600" />;
    if (extension === "ppt" || extension === "pptx")
      return <FileText className="w-5 h-5 text-orange-600" />;
    if (extension === "zip" || extension === "rar" || extension === "tar")
      return <FileArchive className="w-5 h-5 text-yellow-500" />;
    if (extension === "json" || extension === "xml" || extension === "csv")
      return <FileCode className="w-5 h-5 text-gray-500" />;

    return <FileText className="w-5 h-5 text-gray-400" />;
  };

  // Function to convert API file to file item structure
  const convertApiFileToFileItem = (apiFile: ApiFile): FileItem => {
    return {
      id: apiFile.id,
      name: apiFile.name,
      description: apiFile.description,
      preview: apiFile.preview,
      searchable: apiFile.searchable,
      always_on: apiFile.always_on,
      icon: getFileIcon(apiFile.name),
    };
  };

  const getAgentFiles = async () => {
    try {
      setLoading(true);
      const data = await fileService.getAgentFiles(agentId);
      console.log("Agent Files:", data);

      // Convert API files to file item structure
      const fileItems = data.map(convertApiFileToFileItem);
      setFiles(fileItems);
    } catch (error) {
      console.error("Error fetching agent files:", error);
      toast({
        title: "Error",
        description: "Failed to load agent files",
        variant: "destructive",
      });
      // Fallback to mock files if API fails
      setFiles([
        {
          id: "1",
          name: "Training_Data.json",
          description: "Training data for the agent",
          preview: '{"data": "sample training data"}',
          searchable: true,
          always_on: false,
          icon: getFileIcon("Training_Data.json"),
        },
        {
          id: "2",
          name: "FAQ_Database.json",
          description: "Frequently asked questions database",
          preview:
            '{"faq": [{"question": "What is AI?", "answer": "Artificial Intelligence"}]}',
          searchable: true,
          always_on: true,
          icon: getFileIcon("FAQ_Database.json"),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getFileDetails = async (
    fileId: string
  ): Promise<FileDetails | null> => {
    try {
      const data = await fileService.getFileDetails(agentId, fileId);
      console.log("File Details:", data);
      return data;
    } catch (error) {
      console.error("Error fetching file details:", error);
      toast({
        title: "Error",
        description: "Failed to load file details",
        variant: "destructive",
      });
      return null;
    }
  };

  useEffect(() => {
    getAgentFiles();
  }, [agentId]);

  const handleAddFile = () => {
    setEditingFile(null);
    setRemovedStoredFiles([]); // reset removed list for fresh add
    setFileForm({
      name: "",
      description: "",
      contents: "",
      searchable: false,
      always_on: false,
      selectedFiles: [],
    });
    setIsAddEditDialogOpen(true);
  };

  const handleEditFile = async (fileId: string) => {
    const fileDetails = await getFileDetails(fileId);
    if (!fileDetails) return;
    setEditingFile(fileDetails);
    setRemovedStoredFiles([]); // reset removed list for this edit
    setFileForm({
      name: fileDetails.name,
      description: fileDetails.description,
      contents: fileDetails.contents,
      searchable: fileDetails.searchable,
      always_on: fileDetails.always_on,
      selectedFiles: fileDetails.signed_urls || [],
    });

    setIsAddEditDialogOpen(true);
  };

  const handleSaveFile = async () => {
    if (!fileForm.name.trim()) {
      toast({
        title: "Error",
        description: "File name is required",
        variant: "destructive",
      });
      return;
    }
    try {
      setLoading(true);
      if (editingFile) {
        await fileService.updateFile(agentId, editingFile.id, fileForm);
      } else {
        await fileService.createFile(agentId, fileForm);
      }
      await getAgentFiles();
      toast({
        title: "Success",
        description: editingFile
          ? "File updated successfully"
          : "File created successfully",
      });
      setIsAddEditDialogOpen(false);
    } catch (error: any) {
      console.error("Error saving file:", error);
      toast({
        title: "Error",
        description: editingFile
          ? error?.response?.data?.error
          : error?.response?.data?.error,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      setLoading(true);
      await fileService.deleteFile(agentId, fileId);

      await getAgentFiles();
      toast({
        title: "Success",
        description: "File deleted successfully",
      });
      setIsDeleteDialogOpen(false);
      setFileToDelete(null);
    } catch (error) {
      console.error("Error deleting file:", error);
      toast({
        title: "Error",
        description: "Failed to delete file",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const confirmDelete = (file: FileItem) => {
    setFileToDelete(file);
    setIsDeleteDialogOpen(true);
  };

  const handleViewFile = async (fileId: string) => {
    const fileDetails = await getFileDetails(fileId);
    if (fileDetails) {
      setSelectedFile(fileDetails);
      setIsViewDialogOpen(true);
    }
  };

  const clearContents = () => {
    setFileForm({ ...fileForm, contents: "" });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const newFiles = Array.from(e.target.files); // array of File
    console.log(fileForm?.selectedFiles, "Verify Previous File");
    setFileForm((prev: any) => {
      const existingFiles: any[] = prev.selectedFiles ?? [];
      const existingNames = new Set(
        existingFiles.map((f: any) => (f instanceof File ? f.name : f.filename))
      );
      const uniqueNewFiles = newFiles.filter(
        (file) => !existingNames.has(file.name)
      );
      return {
        ...prev,
        selectedFiles: [...existingFiles, ...uniqueNewFiles],
      };
    });
    e.target.value = "";
  };

  const handleRemoveSelectedFile = (index: number) => {
    setFileForm((prev: any) => {
      if (!prev.selectedFiles) return prev;
      const updated = [...prev.selectedFiles];
      const removed = updated[index];

      if (removed && !(removed instanceof File)) {
        setRemovedStoredFiles((prevRemoved) => {
          const exists = prevRemoved.some(
            (f) =>
              f.filename === removed.filename &&
              f.signed_url === removed.signed_url
          );
          if (exists) return prevRemoved;
          return [...prevRemoved, removed];
        });
      }

      updated.splice(index, 1);
      return {
        ...prev,
        selectedFiles: updated,
      };
    });
  };

  const handleRevertStoredFile = (file: any) => {
    setFileForm((prev: any) => ({
      ...prev,
      selectedFiles: [...(prev.selectedFiles ?? []), file],
    }));
    setRemovedStoredFiles((prev) =>
      prev.filter(
        (f) =>
          !(f.filename === file.filename && f.signed_url === file.signed_url)
      )
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Files</h2>
          <p className="text-muted-foreground">
            Manage agent training data and resources
          </p>
        </div>
        <Button
          onClick={handleAddFile}
          className="bg-gradient-primary hover:opacity-90"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add File
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {[...Array(4)].map((_, index) => (
            <Card key={index} className="shadow-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-muted rounded-lg animate-pulse"></div>
                    <div>
                      <div className="h-5 bg-muted rounded w-32 animate-pulse mb-2"></div>
                      <div className="h-4 bg-muted rounded w-48 animate-pulse"></div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="h-8 bg-muted rounded w-20 animate-pulse"></div>
                    <div className="h-8 bg-muted rounded w-8 animate-pulse"></div>
                    <div className="h-8 bg-muted rounded w-8 animate-pulse"></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : files.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 animate-fade-in">
          <div className="relative mb-8">
            {/* File Icon */}
            <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4 animate-bounce">
              <FolderOpen className="w-12 h-12 text-white" />
            </div>

            {/* Upload Icon */}
            <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center absolute -bottom-2 -right-2 animate-pulse">
              <Plus className="w-10 h-10 text-white" />
            </div>
          </div>

          <div className="text-center max-w-md">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4 animate-slide-up">
              No Files Yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-8 leading-relaxed animate-slide-up-delay">
              Add files to provide your agent with training data, documentation,
              and resources to enhance its capabilities.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up-delay-2">
              <Button
                onClick={handleAddFile}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Your First File
              </Button>

              <Button
                variant="outline"
                className="border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 px-8 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105"
              >
                <FolderOpen className="w-5 h-5 mr-2" />
                Learn More
              </Button>
            </div>
          </div>

          {/* Decorative elements */}
          <div className="absolute top-10 left-10 w-2 h-2 bg-blue-400 rounded-full animate-ping opacity-75"></div>
          <div
            className="absolute top-20 right-20 w-3 h-3 bg-purple-400 rounded-full animate-ping opacity-75"
            style={{ animationDelay: "0.5s" }}
          ></div>
          <div
            className="absolute bottom-20 left-20 w-2 h-2 bg-green-400 rounded-full animate-ping opacity-75"
            style={{ animationDelay: "1s" }}
          ></div>
          <div
            className="absolute bottom-10 right-10 w-3 h-3 bg-teal-400 rounded-full animate-ping opacity-75"
            style={{ animationDelay: "1.5s" }}
          ></div>
        </div>
      ) : (
        <div className="grid gap-4">
          {files.map((file, index) => (
            <Card
              key={file.id}
              className="shadow-card hover:shadow-card-hover transition-all duration-300 hover-scale animate-fade-in"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center transition-colors duration-200">
                      {file.icon}
                    </div>
                    <div>
                      <h3 className="font-medium">{file.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {file.description}
                      </p>
                      <div className="flex items-center space-x-2 mt-1">
                        {file.searchable && (
                          <Badge variant="secondary" className="text-xs">
                            Searchable
                          </Badge>
                        )}
                        {file.always_on && (
                          <Badge variant="default" className="text-xs">
                            Always On
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewFile(file.id)}
                      className="hover-scale"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditFile(file.id)}
                      className="hover-scale"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => confirmDelete(file)}
                      className="hover:bg-destructive hover:text-destructive-foreground hover-scale"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit File Dialog */}
      <Dialog open={isAddEditDialogOpen} onOpenChange={setIsAddEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingFile ? "Edit File" : "Add File"}</DialogTitle>
            <DialogDescription>
              {editingFile
                ? "Update file details and content"
                : "Create a new file with content"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="fileName" className="text-sm font-medium">
                File Name*
              </Label>
              <Input
                id="fileName"
                value={fileForm.name}
                onChange={(e) =>
                  setFileForm({ ...fileForm, name: e.target.value })
                }
                placeholder="Enter file name..."
                className={!fileForm.name.trim() ? "border-red-500" : ""}
              />
            </div>
            <div>
              <Label htmlFor="fileDescription" className="text-sm font-medium">
                File Description
              </Label>
              <Input
                id="fileDescription"
                value={fileForm.description}
                onChange={(e) =>
                  setFileForm({ ...fileForm, description: e.target.value })
                }
                placeholder="Enter file description..."
              />
            </div>
            <div>
              <Label htmlFor="fileUpload" className="text-sm font-medium">
                Upload Files
              </Label>
              <Input
                id="fileUpload"
                type="file"
                multiple
                accept=".png, .gif, .doc, .pdf, .xlsx, .csv, .xls, .jpg, .docx, .jpeg"
                onChange={handleFileChange}
                className="cursor-pointer"
              />
              {fileForm.selectedFiles?.map((item: any, index: number) => {
                const isStored = !(item instanceof File);
                return (
                  <div
                    key={index}
                    className="mt-2 flex items-center justify-between rounded-md border bg-muted/60 px-3 py-2 text-sm"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium truncate max-w-[240px]">
                        {isStored ? item.filename : item.name}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSelectedFile(index)}
                      className="text-red-500 hover:text-red-700 font-semibold text-xs ml-3"
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
              {removedStoredFiles.length > 0 && (
                <div className="mt-4 border-t pt-3">
                  <p className="text-xs text-muted-foreground mb-1">
                    Removed stored files (you can revert before saving):
                  </p>
                  {removedStoredFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="mt-1 flex items-center justify-between rounded-md border bg-amber-50 px-3 py-2 text-xs"
                    >
                      <span className="truncate max-w-[240px]">
                        {file.filename}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRevertStoredFile(file)}
                        className="text-blue-600 hover:text-blue-800 font-semibold ml-3"
                      >
                        Revert
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="fileContents" className="text-sm font-medium">
                Contents
              </Label>
              <div className="relative">
                <Textarea
                  id="fileContents"
                  value={fileForm.contents}
                  onChange={(e) =>
                    setFileForm({ ...fileForm, contents: e.target.value })
                  }
                  placeholder="Enter file contents..."
                  className="min-h-[200px] font-mono text-sm scrollbar-modern"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearContents}
                  className="absolute top-2 right-2 h-6 w-6 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="searchable"
                  checked={fileForm.searchable}
                  onCheckedChange={(checked) =>
                    setFileForm({ ...fileForm, searchable: checked as boolean })
                  }
                />
                <Label htmlFor="searchable" className="text-sm font-medium">
                  Searchable
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="alwaysOn"
                  checked={fileForm.always_on}
                  onCheckedChange={(checked) =>
                    setFileForm({ ...fileForm, always_on: checked as boolean })
                  }
                />
                <Label htmlFor="alwaysOn" className="text-sm font-medium">
                  Add to Context
                </Label>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsAddEditDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleSaveFile} disabled={!fileForm.name.trim()}>
                {editingFile ? "Update" : "Create"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* File View Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>{selectedFile?.name}</DialogTitle>
            <DialogDescription>{selectedFile?.description}</DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-4">
            {selectedFile && (
              <>
                <div className="flex items-center space-x-4">
                  {selectedFile.searchable && (
                    <Badge variant="secondary">Searchable</Badge>
                  )}
                  {selectedFile.always_on && (
                    <Badge variant="default">Always On</Badge>
                  )}
                </div>

                <div className="bg-muted rounded-lg p-4 max-h-96 overflow-auto scrollbar-modern">
                  {selectedFile.contents ? (
                    <pre className="text-sm whitespace-pre-wrap font-mono">
                      {selectedFile.contents}
                    </pre>
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No content available</p>
                    </div>
                  )}
                </div>
                {selectedFile?.signed_urls?.length ? (
                  <div className="mt-2">
                    <div className="text-sm font-medium text-[#2e3440] mb-1">
                      Attached file
                      {selectedFile?.signed_urls.length > 1 ? "s" : ""}
                    </div>
                    <div className="space-y-2">
                      {selectedFile?.signed_urls?.map((file, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between rounded-md border bg-muted/60 px-3 py-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="w-4 h-4 shrink-0 text-muted-foreground" />
                            <a
                              href={file.signed_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm font-medium text-primary hover:underline truncate"
                              title={file.filename}
                            >
                              {file.filename}
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <div className="flex flex-col items-center text-center space-y-6 py-6">
            {/* Animated Warning Icon */}
            <div className="relative">
              <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center animate-pulse">
                <AlertTriangle className="w-10 h-10 text-red-600 dark:text-red-400" />
              </div>
              {/* Pulsing ring effect */}
              <div className="absolute inset-0 w-20 h-20 border-2 border-red-300 dark:border-red-700 rounded-full animate-ping opacity-75"></div>
            </div>
            {/* File Icon with Delete Animation */}
            <div className="relative">
              <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                {fileToDelete?.icon}
              </div>
              {/* Animated delete line */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-full h-0.5 bg-red-500 transform rotate-45 animate-pulse"></div>
              </div>
            </div>
            <div className="space-y-2">
              <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                Delete File
              </DialogTitle>
              <DialogDescription className="text-gray-600 dark:text-gray-400">
                Are you sure you want to delete{" "}
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  "{fileToDelete?.name}"
                </span>
                ?
              </DialogDescription>
              <p className="text-sm text-gray-500 dark:text-gray-500">
                This action cannot be undone. The file will be permanently
                removed from your agent.
              </p>
            </div>
            {/* Action Buttons */}
            <div className="flex space-x-3 w-full">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setFileToDelete(null);
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={() =>
                  fileToDelete && handleDeleteFile(fileToDelete.id)
                }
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

export default FileManager;
