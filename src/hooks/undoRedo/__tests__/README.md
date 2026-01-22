# Undo/Redo Test Suite

This directory contains comprehensive tests for the undo/redo functionality in the Workflow Editor.

## Test Files

### Core Tests
- **`useUndoRedo.test.ts`** - Tests for the main undo/redo hook
- **`LocalStorageProvider.test.ts`** - Tests for localStorage provider with edge cases
- **`APIProvider.test.ts`** - Tests for API provider (future backend support)
- **`ProviderFactory.test.ts`** - Tests for provider factory and switching
- **`edgeCases.test.ts`** - Comprehensive edge case testing

### Integration Tests
- **`WorkflowEditorUndoRedo.test.tsx`** - Integration tests for WorkflowEditor component

### Test Utilities
- **`testSetup.ts`** - Test setup, mocks, and utilities
- **`runTests.ts`** - Manual test runner and scenarios

## Test Coverage

### ✅ Core Functionality
- [x] Node creation undo/redo
- [x] Node deletion undo/redo (with connection restoration)
- [x] Node position movement undo/redo
- [x] Pin creation undo/redo
- [x] Pin deletion undo/redo (with connection handling)
- [x] Connection creation undo/redo
- [x] Connection deletion undo/redo
- [x] Node detail updates undo/redo (with debouncing)

### ✅ Edge Cases
- [x] Node deletion when source/target nodes no longer exist
- [x] API failures during undo/redo operations
- [x] Race conditions with rapid undo/redo clicks
- [x] Large history management (1000+ actions)
- [x] Rapid sequential actions
- [x] Invalid data handling
- [x] Provider switching without data loss
- [x] Memory management and cleanup

### ✅ Performance
- [x] Large history performance (1000+ actions)
- [x] Rapid action recording
- [x] Memory usage optimization
- [x] localStorage quota handling
- [x] LRU eviction testing

### ✅ Error Handling
- [x] localStorage quota exceeded
- [x] API network errors
- [x] Invalid JSON data
- [x] Missing required fields
- [x] Circular reference handling
- [x] Provider creation errors

### ✅ Security
- [x] Data sanitization (sensitive field removal)
- [x] Same-origin policy compliance
- [x] History clearing on workflow switch
- [x] Automatic cleanup on unmount

## Running Tests

### Unit Tests
```bash
# Run all undo/redo tests
npm test -- --testPathPattern="undoRedo"

# Run specific test file
npm test -- useUndoRedo.test.ts
npm test -- LocalStorageProvider.test.ts
npm test -- APIProvider.test.ts
npm test -- ProviderFactory.test.ts
npm test -- edgeCases.test.ts
```

### Integration Tests
```bash
# Run WorkflowEditor integration tests
npm test -- WorkflowEditorUndoRedo.test.tsx
```

### Manual Tests
```typescript
import { runManualTests } from './runTests';

// Run comprehensive manual test suite
const results = await runManualTests();
console.log(`Tests passed: ${results.passed}/${results.total}`);
```

## Test Scenarios

### 1. Basic Undo/Redo Flow
```typescript
// Record action
recordAction({ type: 'NODE_CREATE', nodeId: 'node1', node: mockNode });

// Undo
await undo(); // Should delete node and call API

// Redo
await redo(); // Should recreate node and call API
```

### 2. Node Deletion with Connections
```typescript
// Record deletion with connections
recordAction({
    type: 'NODE_DELETE',
    nodeId: 'node1',
    node: mockNode,
    connections: [mockEdge]
});

// Undo should restore node and connections
await undo(); // Should recreate node and restore connections
```

### 3. Multiple Sequential Actions
```typescript
// Record multiple actions
recordAction(action1);
recordAction(action2);
recordAction(action3);

// Undo all
await undo(); // Undo action3
await undo(); // Undo action2
await undo(); // Undo action1

// Redo all
await redo(); // Redo action1
await redo(); // Redo action2
await redo(); // Redo action3
```

### 4. Edge Cases
```typescript
// Handle missing nodes during undo
const action = {
    type: 'NODE_DELETE',
    nodeId: 'deleted-node',
    connections: [{ source: 'missing-node', target: 'deleted-node' }]
};

await undo(); // Should skip connection restoration for missing nodes
```

## Performance Benchmarks

### Expected Performance
- **1000 actions recording**: < 1000ms
- **Single undo/redo operation**: < 100ms
- **History loading**: < 50ms
- **History saving**: < 50ms

### Memory Usage
- **1000 actions**: < 10MB
- **No memory leaks**: Verified with cleanup tests
- **Efficient storage**: LRU eviction prevents bloat

## Error Scenarios

### localStorage Quota Exceeded
```typescript
// Simulate quota exceeded
simulateQuotaExceeded();

// Should handle gracefully with LRU eviction
await provider.saveHistory(workflowId, largeHistory);
```

### API Failures
```typescript
// Simulate API error
simulateAPIError(workflowAPI, 'deleteNode', new Error('API Error'));

// Should handle gracefully
await undo(); // Should update local state even if API fails
```

### Network Timeouts
```typescript
// Simulate network timeout
simulateNetworkTimeout(workflowAPI, 'createNode');

// Should handle gracefully
await redo(); // Should not throw error
```

## Test Data

### Mock Objects
```typescript
// Mock node
const mockNode = createMockNode('node1', { x: 100, y: 100 });

// Mock edge
const mockEdge = createMockEdge('edge1', 'node1', 'node2');

// Mock workflow API
const mockAPI = createMockWorkflowAPI();

// Mock action
const mockAction = createMockAction('NODE_CREATE', 'node1', mockNode);
```

### Test Scenarios
```typescript
// All available test scenarios
const scenarios = {
    nodeCreation: testScenarios.nodeCreation,
    nodeDeletion: testScenarios.nodeDeletion,
    nodeMovement: testScenarios.nodeMovement,
    pinCreation: testScenarios.pinCreation,
    pinDeletion: testScenarios.pinDeletion,
    connectionCreation: testScenarios.connectionCreation,
    connectionDeletion: testScenarios.connectionDeletion,
    nodeUpdate: testScenarios.nodeUpdate,
};
```

## Continuous Integration

### GitHub Actions
```yaml
# .github/workflows/test.yml
- name: Run Undo/Redo Tests
  run: |
    npm test -- --testPathPattern="undoRedo" --coverage
    npm test -- WorkflowEditorUndoRedo.test.tsx
```

### Coverage Requirements
- **Statements**: > 95%
- **Branches**: > 90%
- **Functions**: > 95%
- **Lines**: > 95%

## Debugging Tests

### Enable Debug Logging
```typescript
// In test files
console.log = jest.fn(); // Capture console output
console.error = jest.fn(); // Capture errors
```

### Performance Debugging
```typescript
// Measure performance
const duration = await measurePerformance(async () => {
    // Test operation
});
console.log(`Operation took: ${duration}ms`);
```

### Memory Debugging
```typescript
// Check memory usage
const memBefore = process.memoryUsage();
// Perform operations
const memAfter = process.memoryUsage();
console.log('Memory delta:', memAfter.heapUsed - memBefore.heapUsed);
```

## Contributing

### Adding New Tests
1. Create test file in appropriate directory
2. Follow naming convention: `*.test.ts` or `*.test.tsx`
3. Import test utilities from `testSetup.ts`
4. Use existing test scenarios when possible
5. Add edge cases for new functionality

### Test Guidelines
- **Arrange**: Set up test data and mocks
- **Act**: Perform the operation being tested
- **Assert**: Verify expected outcomes
- **Cleanup**: Reset mocks and state

### Performance Testing
- Always measure performance for operations with > 100 items
- Set reasonable performance thresholds
- Test both best-case and worst-case scenarios
- Include memory usage verification

## Troubleshooting

### Common Issues
1. **Mock not working**: Check import paths and jest.mock() calls
2. **Async test failures**: Use `await act()` for async operations
3. **Memory leaks**: Verify cleanup in `afterEach` hooks
4. **Performance issues**: Check for unnecessary re-renders or operations

### Debug Commands
```bash
# Run tests with verbose output
npm test -- --verbose --testPathPattern="undoRedo"

# Run tests with coverage
npm test -- --coverage --testPathPattern="undoRedo"

# Run specific test
npm test -- --testNamePattern="should handle node creation undo/redo"
```
