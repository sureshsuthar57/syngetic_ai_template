# Connector Line Behavior Implementation

This document describes the implementation of connector line behavior requirements for the Workflow Editor.

## Overview

The connector line behavior system implements precise visual states for workflow connector lines based on editor mode, node selection, and debug session state. The implementation follows a centralized theme system with clear separation of concerns.

## Architecture

### Core Components

1. **`connectorTheme.ts`** - Centralized styling logic and theme utilities
2. **`connectorAnimations.css`** - CSS animations for flowing effects
3. **`TurboEdge.tsx`** - Updated edge component using the theme system
4. **`WorkflowEditor.tsx`** - State management and mode transitions

### State Management

The system tracks three main states:

- **Editor Mode**: `'edit' | 'test-run' | 'debug'`
- **Node Selection**: Tracks which node is currently selected
- **Debug Session**: Tracks active connectors and session state

## Implementation Rules

### 1) Editing Mode Appearance

- **Rule 1.1**: All connector lines are thin and static (no animation)
- **Rule 1.2**: Flowing/animated lines are prohibited while editing
- **Rule 1.3**: Lines use neutral color (light gray) without gradients

**Implementation**: 
- `editorMode === 'edit'` → `strokeWidth: 1.5`, `stroke: '#c7c7c7'`, `animation: none`

### 2) Node Selection Highlighting

- **Rule 2.1**: Lines connected to selected node highlight
- **Rule 2.2**: Highlighted lines use gradient color and are thicker
- **Rule 2.3**: Only connected lines change; others remain in edit mode styling

**Implementation**:
- `isConnectedToSelected === true` → `strokeWidth: 2.5`, `stroke: 'url(#edge-gradient)'`

### 3) Test Run & Debugging Behavior

- **Rule 3.1**: Test Run activates flowing animation with gray color
- **Rule 3.2**: Debug mode shows colored gradients only for active connectors
- **Rule 3.3**: Inactive lines remain gray during debug session
- **Rule 3.4**: Colored lines persist until debug cancellation/restart
- **Rule 3.5**: Debug restart resets all lines to gray

**Implementation**:
- `editorMode === 'test-run'` → `stroke: '#b5b5b5'`, `animation: flowing`
- `editorMode === 'debug'` + `isActiveInDebug` → colored gradients + flowing
- `editorMode === 'debug'` + `!isActiveInDebug` → `stroke: '#b5b5b5'`

### 4) Flowing Line Colors

- **Rule 4.1**: Uses existing gradient color scheme
- **Rule 4.2**: No custom colors unless explicitly approved

**Implementation**: Reuses existing `url(#edge-gradient)` and debug state colors

### 5) General Conditions

- **Condition A**: Automatic mode detection and enforcement
- **Condition B**: Immediate visual updates on mode changes
- **Condition C**: Smooth transitions without noticeable delay
- **Condition D**: Comprehensive test coverage

## Usage

### Basic Usage

```typescript
import { getConnectorLineStyle, type ConnectorLineState } from './connectorTheme';

const state: ConnectorLineState = {
  mode: 'edit',
  isConnectedToSelected: false,
  isActiveInDebug: false,
  isActivatedThisSession: false
};

const style = getConnectorLineStyle(state);
// Returns: { strokeWidth: 1.5, stroke: '#c7c7c7' }
```

### Mode Transitions

```typescript
// Edit mode (default)
setEditorMode('edit');

// Test run mode
setEditorMode('test-run');

// Debug mode
setEditorMode('debug');
```

### Node Selection

```typescript
// Select a node
setSelectedNode(node);

// This automatically updates all edges to check isConnectedToSelected
```

## Testing

### Unit Tests

- **`connectorTheme.test.ts`** - Tests all theme utility functions
- Covers all mode combinations and edge cases
- Validates color, thickness, and animation logic

### Integration Tests

- **`TurboEdge.test.tsx`** - Tests component integration
- **`WorkflowEditorConnectorLines.test.tsx`** - Tests full workflow behavior
- Validates mode transitions and state management

### Manual Testing Checklist

1. **Edit Mode**:
   - [ ] All lines are thin and static
   - [ ] Lines use neutral gray color
   - [ ] No animations visible

2. **Node Selection**:
   - [ ] Connected lines become thicker
   - [ ] Connected lines show gradient color
   - [ ] Non-connected lines remain unchanged

3. **Test Run Mode**:
   - [ ] All lines show flowing animation
   - [ ] All lines remain gray
   - [ ] No colored gradients

4. **Debug Mode**:
   - [ ] Only active connectors show colored gradients
   - [ ] Inactive lines remain gray
   - [ ] Colored lines persist until cancel/restart

5. **Mode Transitions**:
   - [ ] Changes apply immediately
   - [ ] No visual glitches or delays
   - [ ] Smooth transitions between states

## Performance Considerations

- **Memoization**: Connector line styles are memoized to prevent unnecessary recalculations
- **Batch Updates**: State changes are batched to minimize re-renders
- **CSS Transitions**: Smooth visual transitions using CSS transitions
- **Efficient Updates**: Only affected edges are updated when state changes

## Future Enhancements

1. **Custom Color Schemes**: Support for user-defined color palettes
2. **Animation Customization**: Configurable animation speeds and styles
3. **Accessibility**: High contrast mode and reduced motion support
4. **Performance**: Virtual rendering for large graphs

## Troubleshooting

### Common Issues

1. **Lines not updating**: Check that `editorMode` state is properly set
2. **Animation not working**: Verify CSS animations are loaded
3. **Colors not applying**: Check that gradient definitions are present in SVG
4. **Performance issues**: Ensure proper memoization of style calculations

### Debug Mode

Enable debug logging by setting:
```typescript
localStorage.setItem('connector-debug', 'true');
```

This will log all connector line state changes to the console.



