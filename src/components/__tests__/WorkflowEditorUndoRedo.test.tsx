import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ReactFlowProvider } from '@xyflow/react';
import { WorkflowEditor } from '../WorkflowEditor';
import { useWorkflowAPI } from '@/services/workflowService';

// Mock the workflow API
jest.mock('@/services/workflowService', () => ({
    useWorkflowAPI: jest.fn(),
}));

// Mock the undo/redo configuration
jest.mock('@/config/undoRedoConfig', () => ({
    getUndoRedoProvider: () => 'localStorage',
    getDebounceTime: () => 300,
}));

// Mock the undo/redo hook
jest.mock('@/hooks/useUndoRedo', () => ({
    useUndoRedo: jest.fn(() => ({
        recordAction: jest.fn(),
        undo: jest.fn(),
        redo: jest.fn(),
        canUndo: true,
        canRedo: false,
        clearHistory: jest.fn(),
        isProcessing: false,
    })),
}));

// Mock other dependencies
jest.mock('@/contexts/GlobalClipboardContext', () => ({
    useGlobalClipboard: () => ({
        clipboard: null,
        setClipboard: jest.fn(),
        clearClipboard: jest.fn(),
        isClipboardValid: jest.fn(() => true),
    }),
}));

jest.mock('react-router-dom', () => ({
    useNavigate: () => jest.fn(),
}));

const mockWorkflowAPI = {
    getAgentWorkflows: jest.fn(),
    getWorkflowById: jest.fn(),
    createNode: jest.fn(),
    deleteNode: jest.fn(),
    updateNodePosition: jest.fn(),
    createInputPin: jest.fn(),
    createOutputPin: jest.fn(),
    createNextPin: jest.fn(),
    deletePin: jest.fn(),
    createConnection: jest.fn(),
    deleteConnection: jest.fn(),
    updateNode: jest.fn(),
    getNodeTypes: jest.fn(),
    clearNodeTypesCache: jest.fn(),
    saveUndoRedoHistory: jest.fn(),
    loadUndoRedoHistory: jest.fn(),
    clearUndoRedoHistory: jest.fn(),
};

const WorkflowEditorWithProvider = (props: any) => (
    <ReactFlowProvider>
        <WorkflowEditor {...props} />
    </ReactFlowProvider>
);

describe('WorkflowEditor Undo/Redo Integration', () => {
    beforeEach(() => {
        (useWorkflowAPI as jest.Mock).mockReturnValue(mockWorkflowAPI);
        jest.clearAllMocks();
    });

    it('should render undo/redo buttons', () => {
        render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        // Check if undo/redo buttons are present
        const undoButton = screen.getByTitle('Undo (Ctrl+Z)');
        const redoButton = screen.getByTitle('Redo (Ctrl+Y)');

        expect(undoButton).toBeInTheDocument();
        expect(redoButton).toBeInTheDocument();
    });

    it('should handle undo button click', async () => {
        const mockUndo = jest.fn();
        const { useUndoRedo } = require('@/hooks/useUndoRedo');
        useUndoRedo.mockReturnValue({
            recordAction: jest.fn(),
            undo: mockUndo,
            redo: jest.fn(),
            canUndo: true,
            canRedo: false,
            clearHistory: jest.fn(),
            isProcessing: false,
        });

        render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        const undoButton = screen.getByTitle('Undo (Ctrl+Z)');
        fireEvent.click(undoButton);

        expect(mockUndo).toHaveBeenCalled();
    });

    it('should handle redo button click', async () => {
        const mockRedo = jest.fn();
        const { useUndoRedo } = require('@/hooks/useUndoRedo');
        useUndoRedo.mockReturnValue({
            recordAction: jest.fn(),
            undo: jest.fn(),
            redo: mockRedo,
            canUndo: false,
            canRedo: true,
            clearHistory: jest.fn(),
            isProcessing: false,
        });

        render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        const redoButton = screen.getByTitle('Redo (Ctrl+Y)');
        fireEvent.click(redoButton);

        expect(mockRedo).toHaveBeenCalled();
    });

    it('should disable undo button when canUndo is false', () => {
        const { useUndoRedo } = require('@/hooks/useUndoRedo');
        useUndoRedo.mockReturnValue({
            recordAction: jest.fn(),
            undo: jest.fn(),
            redo: jest.fn(),
            canUndo: false,
            canRedo: false,
            clearHistory: jest.fn(),
            isProcessing: false,
        });

        render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        const undoButton = screen.getByTitle('Undo (Ctrl+Z)');
        expect(undoButton).toBeDisabled();
    });

    it('should disable redo button when canRedo is false', () => {
        const { useUndoRedo } = require('@/hooks/useUndoRedo');
        useUndoRedo.mockReturnValue({
            recordAction: jest.fn(),
            undo: jest.fn(),
            redo: jest.fn(),
            canUndo: true,
            canRedo: false,
            clearHistory: jest.fn(),
            isProcessing: false,
        });

        render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        const redoButton = screen.getByTitle('Redo (Ctrl+Y)');
        expect(redoButton).toBeDisabled();
    });

    it('should disable buttons during processing', () => {
        const { useUndoRedo } = require('@/hooks/useUndoRedo');
        useUndoRedo.mockReturnValue({
            recordAction: jest.fn(),
            undo: jest.fn(),
            redo: jest.fn(),
            canUndo: true,
            canRedo: true,
            clearHistory: jest.fn(),
            isProcessing: true,
        });

        render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        const undoButton = screen.getByTitle('Undo (Ctrl+Z)');
        const redoButton = screen.getByTitle('Redo (Ctrl+Y)');

        expect(undoButton).toBeDisabled();
        expect(redoButton).toBeDisabled();
    });

    it('should handle keyboard shortcuts', () => {
        const mockUndo = jest.fn();
        const mockRedo = jest.fn();
        const { useUndoRedo } = require('@/hooks/useUndoRedo');
        useUndoRedo.mockReturnValue({
            recordAction: jest.fn(),
            undo: mockUndo,
            redo: mockRedo,
            canUndo: true,
            canRedo: true,
            clearHistory: jest.fn(),
            isProcessing: false,
        });

        render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        // Test Ctrl+Z (undo)
        fireEvent.keyDown(document, { key: 'z', ctrlKey: true });
        expect(mockUndo).toHaveBeenCalled();

        // Test Ctrl+Y (redo)
        fireEvent.keyDown(document, { key: 'y', ctrlKey: true });
        expect(mockRedo).toHaveBeenCalled();

        // Test Ctrl+Shift+Z (redo alternative)
        fireEvent.keyDown(document, { key: 'z', ctrlKey: true, shiftKey: true });
        expect(mockRedo).toHaveBeenCalledTimes(2);
    });

    it('should not trigger shortcuts when typing in input fields', () => {
        const mockUndo = jest.fn();
        const { useUndoRedo } = require('@/hooks/useUndoRedo');
        useUndoRedo.mockReturnValue({
            recordAction: jest.fn(),
            undo: mockUndo,
            redo: jest.fn(),
            canUndo: true,
            canRedo: false,
            clearHistory: jest.fn(),
            isProcessing: false,
        });

        render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        // Create an input field
        const input = document.createElement('input');
        document.body.appendChild(input);
        input.focus();

        // Test Ctrl+Z in input field
        fireEvent.keyDown(input, { key: 'z', ctrlKey: true });
        expect(mockUndo).not.toHaveBeenCalled();

        // Clean up
        document.body.removeChild(input);
    });

    it('should clear history on workflow change', () => {
        const mockClearHistory = jest.fn();
        const { useUndoRedo } = require('@/hooks/useUndoRedo');
        useUndoRedo.mockReturnValue({
            recordAction: jest.fn(),
            undo: jest.fn(),
            redo: jest.fn(),
            canUndo: false,
            canRedo: false,
            clearHistory: mockClearHistory,
            isProcessing: false,
        });

        const { rerender } = render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        // Change workflow ID
        rerender(
            <WorkflowEditorWithProvider
                workflowId="new-workflow"
                workflowName="New Workflow"
                onBack={jest.fn()}
            />
        );

        expect(mockClearHistory).toHaveBeenCalled();
    });

    it('should clear history on component unmount', () => {
        const mockClearHistory = jest.fn();
        const { useUndoRedo } = require('@/hooks/useUndoRedo');
        useUndoRedo.mockReturnValue({
            recordAction: jest.fn(),
            undo: jest.fn(),
            redo: jest.fn(),
            canUndo: false,
            canRedo: false,
            clearHistory: mockClearHistory,
            isProcessing: false,
        });

        const { unmount } = render(
            <WorkflowEditorWithProvider
                workflowId="test-workflow"
                workflowName="Test Workflow"
                onBack={jest.fn()}
            />
        );

        unmount();

        expect(mockClearHistory).toHaveBeenCalled();
    });
});
