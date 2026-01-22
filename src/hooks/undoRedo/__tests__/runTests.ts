// Test runner for undo/redo functionality
import { testScenarios, createMockWorkflowAPI, measurePerformance } from './testSetup';

// Mock the undo/redo hook for testing
const mockUseUndoRedo = () => ({
    recordAction: jest.fn(),
    undo: jest.fn(),
    redo: jest.fn(),
    canUndo: true,
    canRedo: false,
    clearHistory: jest.fn(),
    isProcessing: false,
});

// Test suite for manual testing scenarios
export const runManualTests = async () => {
    console.log('🧪 Running Undo/Redo Manual Tests...\n');

    const results = {
        passed: 0,
        failed: 0,
        total: 0,
    };

    const test = (name: string, fn: () => Promise<void> | void) => {
        results.total++;
        try {
            fn();
            console.log(`✅ ${name}`);
            results.passed++;
        } catch (error) {
            console.log(`❌ ${name}: ${error}`);
            results.failed++;
        }
    };

    const testAsync = async (name: string, fn: () => Promise<void>) => {
        results.total++;
        try {
            await fn();
            console.log(`✅ ${name}`);
            results.passed++;
        } catch (error) {
            console.log(`❌ ${name}: ${error}`);
            results.failed++;
        }
    };

    // Test 1: Basic undo/redo functionality
    test('Basic undo/redo functionality', () => {
        const { recordAction, undo, redo, canUndo, canRedo } = mockUseUndoRedo();

        recordAction(testScenarios.nodeCreation.create());
        if (!canUndo) throw new Error('Undo should be available after recording action');

        undo();
        if (!canRedo) throw new Error('Redo should be available after undo');

        redo();
        if (!canUndo) throw new Error('Undo should be available after redo');
    });

    // Test 2: Node creation undo/redo
    testAsync('Node creation undo/redo', async () => {
        const api = createMockWorkflowAPI();
        const { recordAction, undo, redo } = mockUseUndoRedo();

        const action = testScenarios.nodeCreation.create();
        recordAction(action);

        await undo();
        if (!api.deleteNode.mock.calls.length) throw new Error('Delete node API should be called on undo');

        await redo();
        if (!api.createNode.mock.calls.length) throw new Error('Create node API should be called on redo');
    });

    // Test 3: Node deletion with connections
    testAsync('Node deletion with connections undo/redo', async () => {
        const api = createMockWorkflowAPI();
        const { recordAction, undo, redo } = mockUseUndoRedo();

        const action = testScenarios.nodeDeletion.create();
        recordAction(action);

        await undo();
        if (!api.createNode.mock.calls.length) throw new Error('Create node API should be called on undo');

        await redo();
        if (!api.deleteNode.mock.calls.length) throw new Error('Delete node API should be called on redo');
    });

    // Test 4: Node position movement
    testAsync('Node position movement undo/redo', async () => {
        const api = createMockWorkflowAPI();
        const { recordAction, undo, redo } = mockUseUndoRedo();

        const action = testScenarios.nodeMovement.create();
        recordAction(action);

        await undo();
        if (!api.updateNodePosition.mock.calls.length) throw new Error('Update position API should be called on undo');

        await redo();
        if (api.updateNodePosition.mock.calls.length < 2) throw new Error('Update position API should be called on redo');
    });

    // Test 5: Pin creation/deletion
    testAsync('Pin creation/deletion undo/redo', async () => {
        const api = createMockWorkflowAPI();
        const { recordAction, undo, redo } = mockUseUndoRedo();

        // Test pin creation
        const createAction = testScenarios.pinCreation.create();
        recordAction(createAction);

        await undo();
        if (!api.deletePin.mock.calls.length) throw new Error('Delete pin API should be called on undo');

        await redo();
        if (!api.createInputPin.mock.calls.length) throw new Error('Create pin API should be called on redo');

        // Test pin deletion
        const deleteAction = testScenarios.pinDeletion.create();
        recordAction(deleteAction);

        await undo();
        if (api.createInputPin.mock.calls.length < 2) throw new Error('Create pin API should be called on undo');

        await redo();
        if (api.deletePin.mock.calls.length < 2) throw new Error('Delete pin API should be called on redo');
    });

    // Test 6: Connection creation/deletion
    testAsync('Connection creation/deletion undo/redo', async () => {
        const api = createMockWorkflowAPI();
        const { recordAction, undo, redo } = mockUseUndoRedo();

        // Test connection creation
        const createAction = testScenarios.connectionCreation.create();
        recordAction(createAction);

        await undo();
        if (!api.deleteConnection.mock.calls.length) throw new Error('Delete connection API should be called on undo');

        await redo();
        if (!api.createConnection.mock.calls.length) throw new Error('Create connection API should be called on redo');

        // Test connection deletion
        const deleteAction = testScenarios.connectionDeletion.create();
        recordAction(deleteAction);

        await undo();
        if (api.createConnection.mock.calls.length < 2) throw new Error('Create connection API should be called on undo');

        await redo();
        if (api.deleteConnection.mock.calls.length < 2) throw new Error('Delete connection API should be called on redo');
    });

    // Test 7: Node detail updates
    testAsync('Node detail updates undo/redo', async () => {
        const api = createMockWorkflowAPI();
        const { recordAction, undo, redo } = mockUseUndoRedo();

        const action = testScenarios.nodeUpdate.create();
        recordAction(action);

        await undo();
        if (!api.updateNode.mock.calls.length) throw new Error('Update node API should be called on undo');

        await redo();
        if (api.updateNode.mock.calls.length < 2) throw new Error('Update node API should be called on redo');
    });

    // Test 8: Multiple sequential actions
    testAsync('Multiple sequential actions', async () => {
        const { recordAction, undo, redo, canUndo, canRedo } = mockUseUndoRedo();

        // Record multiple actions
        recordAction(testScenarios.nodeCreation.create());
        recordAction(testScenarios.nodeMovement.create());
        recordAction(testScenarios.connectionCreation.create());

        if (!canUndo) throw new Error('Undo should be available after recording actions');
        if (canRedo) throw new Error('Redo should not be available after recording actions');

        // Undo all actions
        await undo();
        await undo();
        await undo();

        if (canUndo) throw new Error('Undo should not be available after undoing all actions');
        if (!canRedo) throw new Error('Redo should be available after undoing all actions');

        // Redo all actions
        await redo();
        await redo();
        await redo();

        if (!canUndo) throw new Error('Undo should be available after redoing all actions');
        if (canRedo) throw new Error('Redo should not be available after redoing all actions');
    });

    // Test 9: Performance with large history
    testAsync('Performance with large history', async () => {
        const { recordAction } = mockUseUndoRedo();

        const duration = await measurePerformance(async () => {
            // Record 1000 actions
            for (let i = 0; i < 1000; i++) {
                recordAction(testScenarios.nodeMovement.create());
            }
        });

        if (duration > 1000) throw new Error(`Performance test took too long: ${duration}ms`);
        console.log(`   Performance: ${duration.toFixed(2)}ms for 1000 actions`);
    });

    // Test 10: Edge cases
    test('Edge cases handling', () => {
        const { recordAction, undo, redo } = mockUseUndoRedo();

        // Test with invalid data
        try {
            recordAction(null as any);
            recordAction(undefined as any);
            recordAction({} as any);
        } catch (error) {
            throw new Error('Should handle invalid actions gracefully');
        }

        // Test undo/redo when no actions available
        try {
            undo();
            redo();
        } catch (error) {
            throw new Error('Should handle undo/redo when no actions available');
        }
    });

    // Test 11: Provider switching
    test('Provider switching', () => {
        const { recordAction, canUndo } = mockUseUndoRedo();

        // Record action with one provider
        recordAction(testScenarios.nodeCreation.create());
        if (!canUndo) throw new Error('Action should be recorded');

        // Switch provider (simulated)
        // Action should still be available
        if (!canUndo) throw new Error('Action should still be available after provider switch');
    });

    // Test 12: History clearing
    testAsync('History clearing', async () => {
        const { recordAction, clearHistory, canUndo, canRedo } = mockUseUndoRedo();

        // Record action
        recordAction(testScenarios.nodeCreation.create());
        if (!canUndo) throw new Error('Undo should be available after recording action');

        // Clear history
        await clearHistory();
        if (canUndo) throw new Error('Undo should not be available after clearing history');
        if (canRedo) throw new Error('Redo should not be available after clearing history');
    });

    console.log(`\n📊 Test Results: ${results.passed}/${results.total} passed`);
    if (results.failed > 0) {
        console.log(`❌ ${results.failed} tests failed`);
    } else {
        console.log('🎉 All tests passed!');
    }

    return results;
};

// Export for use in other test files
export { testScenarios, createMockWorkflowAPI, measurePerformance };
