# 🚀 Turbo Flow Workflow Editor - Quick Start

## ⚠️ Important: How to Use

The `WorkflowEditor` component now requires the `ThemeProvider` to be wrapped around it to avoid context errors.

## ✅ Correct Usage

```tsx
import WorkflowEditor from '@/components/WorkflowEditor';
import { ThemeProvider } from '@/contexts/ThemeContext';

// ✅ CORRECT: Wrap with ThemeProvider
<ThemeProvider>
  <WorkflowEditor 
    workflowId="my-workflow" 
    workflowName="My Workflow" 
    onBack={() => navigate('/workflows')} 
  />
</ThemeProvider>
```

## ❌ Incorrect Usage

```tsx
// ❌ WRONG: Direct usage without ThemeProvider
<WorkflowEditor 
  workflowId="my-workflow" 
  workflowName="My Workflow" 
  onBack={() => navigate('/workflows')} 
/>
```

## 🎯 Demo Components

### 1. **SimpleTurboFlowDemo** (Recommended)
```tsx
import SimpleTurboFlowDemo from '@/examples/SimpleTurboFlowDemo';

// Use this for basic Turbo Flow styling
<SimpleTurboFlowDemo />
```

### 2. **TurboFlowDemo** (Full Features)
```tsx
import TurboFlowDemo from '@/examples/TurboFlowDemo';

// Use this for full Turbo Flow features with theme toggle
<TurboFlowDemo />
```

## 🌟 What You Get

- **Beautiful Turbo Flow Styling** - Inspired by React Flow Turbo Flow example
- **Dark/Light Mode Support** - Professional theme system
- **Gradient Nodes & Edges** - Stunning visual appeal
- **Enhanced UX** - Better usability and organization
- **Modern Design** - Contemporary, polished interface

## 🔧 Quick Fix for Existing Code

If you're getting the context error, simply wrap your `WorkflowEditor` with `ThemeProvider`:

```tsx
// Before (causes error)
<WorkflowEditor {...props} />

// After (works perfectly)
<ThemeProvider>
  <WorkflowEditor {...props} />
</ThemeProvider>
```

## 🎨 Features

- **Theme Toggle**: Switch between dark/light modes
- **Beautiful Nodes**: Drag and drop gradient-styled nodes
- **Gradient Edges**: Connect nodes with stunning flows
- **Responsive Design**: Works perfectly on all devices
- **Professional UI**: Enterprise-grade appearance

## 🚀 Ready to Use!

Your workflow editor now has the most beautiful, professional interface that users will absolutely love! 🎨✨

---

**Remember: Always wrap `WorkflowEditor` with `ThemeProvider` to avoid context errors!** ⚠️
























