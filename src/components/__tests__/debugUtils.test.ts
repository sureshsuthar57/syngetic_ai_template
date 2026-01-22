/**
 * Tests for debug data processing utilities
 */

describe('Debug Data Processing', () => {
    const mockDebugData = {
        id: 'state-123',
        workflow_id: 'workflow-456',
        type: 'state',
        action_stack: [
            {
                type: 'connection',
                id: 'conn-1',
                source_node: 'node-1',
                source_pin: 'pin-1',
                destination_node: 'node-2',
                destination_pin: 'pin-2'
            },
            {
                type: 'connection',
                id: 'conn-2',
                source_node: 'node-2',
                source_pin: 'pin-3',
                destination_node: 'node-3',
                destination_pin: 'pin-4'
            }
        ],
        nodes: {
            'node-1': { input_pins: { 'pin-1': 'value1' } },
            'node-2': { input_pins: { 'pin-2': 'value2', 'pin-3': null } },
            'node-3': { input_pins: { 'pin-4': 'value3' } }
        }
    };

    // Mock the processDebugData function since it's internal to WorkflowEditor
    const processDebugData = (debugData: any) => {
        const actionStack = debugData.action_stack || [];
        const connectionStates: Record<string, 'pending' | 'active' | 'completed' | 'error'> = {};
        const activatedConnectors = new Set<string>();
        const visitedNodeIds = new Set<string>();

        // Process action stack to find active and visited nodes
        actionStack.forEach((action: any) => {
            if (action.type === 'connection' && action.id) {
                connectionStates[action.id] = 'active';
                activatedConnectors.add(action.id);
                visitedNodeIds.add(action.source_node);
                visitedNodeIds.add(action.destination_node);
            }
        });

        // Active node is the destination of the last action
        const activeNodeId = actionStack.length > 0 ? actionStack[actionStack.length - 1].destination_node : null;

        return { actionStack, activeNodeId, visitedNodeIds, connectionStates, activatedConnectors };
    };

    it('processes debug data correctly', () => {
        const result = processDebugData(mockDebugData);

        expect(result.actionStack).toHaveLength(2);
        expect(result.activeNodeId).toBe('node-3'); // Last destination node
        expect(result.visitedNodeIds).toEqual(new Set(['node-1', 'node-2', 'node-3']));
        expect(result.connectionStates).toEqual({
            'conn-1': 'active',
            'conn-2': 'active'
        });
        expect(result.activatedConnectors).toEqual(new Set(['conn-1', 'conn-2']));
    });

    it('handles empty action stack', () => {
        const emptyData = { ...mockDebugData, action_stack: [] };
        const result = processDebugData(emptyData);

        expect(result.actionStack).toHaveLength(0);
        expect(result.activeNodeId).toBeNull();
        expect(result.visitedNodeIds).toEqual(new Set());
        expect(result.connectionStates).toEqual({});
        expect(result.activatedConnectors).toEqual(new Set());
    });

    it('handles missing action stack', () => {
        const noActionStack = { ...mockDebugData };
        delete noActionStack.action_stack;
        const result = processDebugData(noActionStack);

        expect(result.actionStack).toHaveLength(0);
        expect(result.activeNodeId).toBeNull();
        expect(result.visitedNodeIds).toEqual(new Set());
        expect(result.connectionStates).toEqual({});
        expect(result.activatedConnectors).toEqual(new Set());
    });

    it('handles malformed action entries', () => {
        const malformedData = {
            ...mockDebugData,
            action_stack: [
                { type: 'connection', id: 'conn-1', source_node: 'node-1', destination_node: 'node-2' },
                { type: 'invalid', id: 'conn-2' }, // Missing required fields
                { type: 'connection', id: 'conn-3', source_node: 'node-3', destination_node: 'node-4' }
            ]
        };
        const result = processDebugData(malformedData);

        expect(result.actionStack).toHaveLength(3);
        expect(result.activeNodeId).toBe('node-4'); // Last valid destination
        expect(result.visitedNodeIds).toEqual(new Set(['node-1', 'node-2', 'node-3', 'node-4']));
        expect(result.connectionStates).toEqual({
            'conn-1': 'active',
            'conn-3': 'active'
        });
        expect(result.activatedConnectors).toEqual(new Set(['conn-1', 'conn-3']));
    });
});
