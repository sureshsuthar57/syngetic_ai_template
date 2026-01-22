# Workflow Creation Guide

## Creating a Menu Selection Workflow

This guide shows you how to create a workflow similar to the "Selection Based Menu Retrieval" example.

### Step 1: Start with Entry Node
1. Drag an **Entry Node** from the Flow Control category to the canvas
2. This represents where your workflow starts

### Step 2: Add Menu Type Parameter
1. Drag a **Parameter Node** from the Data Processing category
2. Configure it to provide the menu type selection
3. Connect the Entry Node's "Next" output to the Parameter Node

### Step 3: Create the Switch Node
1. Drag a **Switch Node** from the Flow Control category
2. This will route the workflow based on the selected menu type
3. Connect the Parameter Node's "Data" output to the Switch Node's "Input"
4. Connect the Entry Node's "Next" to the Switch Node's "Start"

### Step 4: Configure Switch Outputs
1. Double-click the Switch Node to open properties
2. Add the following outputs:
   - Default
   - Pizza
   - Beverages
   - Drinks
   - Toppings
   - Combo

### Step 5: Add API Nodes for Menu Retrieval
1. Drag **API Nodes** for each menu type:
   - Get Pizza Menu
   - Get Beverages Menu
   - Get Pizza Toppings
2. Connect the appropriate Switch outputs to each API Node's "Start" input

### Step 6: Add Text Processing
1. Drag a **Text Node** for the toppings data
2. Connect it to the "Toppings" output from the Switch

### Step 7: Add JSON Conversion
1. Drag a **ToJson Node** to convert text to JSON
2. Connect the Text Node's "Text" output to the ToJson Node's "Text" input
3. Connect the Text Node's "Next" to the ToJson Node's "Start"

### Step 8: Create Response Node
1. Drag a **Response Node** to the canvas
2. This will be your final output node
3. Connect multiple paths to it:
   - API responses from menu nodes
   - JSON data from toppings processing
   - Default paths from the Switch

### Step 9: Apply Auto Layout
1. Click the "Auto Layout" button to automatically arrange nodes
2. The system will use ELK.js or Dagre to create a clean layout

### Step 10: Test and Save
1. Verify all connections are correct
2. Save your workflow
3. Export if needed for sharing

## Tips for Complex Workflows

### Use Categories
- **Flow Control**: Entry, Switch, Iterator nodes
- **Data Processing**: Text, ToJson, Parameter nodes
- **External Services**: API, LLM nodes
- **Data Storage**: Key/Value, Global Data nodes
- **Output**: Response nodes

### Layout Best Practices
- Use Auto Layout for initial arrangement
- Group related nodes together
- Use clear labels and descriptions
- Test connections before finalizing

### Common Patterns
- **Conditional Branching**: Use Switch nodes
- **Data Transformation**: Chain Text → ToJson nodes
- **API Integration**: Use API nodes with proper configuration
- **Parallel Processing**: Multiple paths from Switch outputs

## Example Workflow Structure

```
Entry Node → Parameter Node → Switch Node
    ↓              ↓           ↓
    └──────────────┘           ├── Pizza → API Node → Response
                               ├── Beverages → API Node → Response
                               ├── Toppings → Text Node → ToJson → Response
                               ├── Combo → Multiple Paths
                               └── Default → Response
```

This creates a flexible, maintainable workflow that can handle different menu types and provide appropriate responses based on user selection.

