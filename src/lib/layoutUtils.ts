import ELK from 'elkjs/lib/elk.bundled.js';
import dagre from 'dagre';
import { Node, Edge, Position } from '@xyflow/react';

const elk = new ELK();

// Fix layout utils type issues
export const getELKLayout = async (nodes: Node[], edges: Edge[]) => {
    if (nodes.length === 0) return nodes;

    console.log('Starting ELK layout with:', { nodes: nodes.length, edges: edges.length });

    // Find the Entry node
    const entryNode = nodes.find(node =>
        (node.data as any)?.nodeType === 'Entry' ||
        (node.data as any)?.label?.toLowerCase().includes('entry')
    ) || nodes[0];

    // Separate connected and unattached nodes
    const { connectedNodes, unattachedNodes } = separateConnectedAndUnattachedNodes(nodes, edges, entryNode);

    console.log('ELK node separation:', {
        connected: connectedNodes.length,
        unattached: unattachedNodes.length
    });

    // Layout connected nodes with ELK
    const connectedEdges = edges.filter(edge =>
        connectedNodes.some(node => node.id === edge.source) &&
        connectedNodes.some(node => node.id === edge.target)
    );

    const graph = {
        id: 'root',
        layoutOptions: {
            'elk.algorithm': 'layered',
            'elk.direction': 'RIGHT',
            'elk.spacing.nodeNode': '100',
            'elk.layered.spacing.nodeNodeBetweenLayers': '180',
            'elk.edgeRouting': 'ORTHOGONAL',
            'elk.spacing.edgeNode': '40',
            'elk.spacing.edgeEdge': '20',
            'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
            'elk.layered.nodePlacement.strategy': 'SIMPLE',
            'elk.layered.spacing.edgeNodeBetweenLayers': '30',
            'elk.layered.spacing.edgeEdgeBetweenLayers': '20',
        },
        children: connectedNodes.map((node) => ({
            id: node.id,
            width: 200,
            height: 100,
            ports: [
                // Add ports for all handles - use safe array access
                ...((node.data as any)?.triggerPins || []).map((pin: any, index: number) => ({
                    id: `${node.id}-trigger-${index}`,
                    properties: { 'port.side': 'NORTH', 'port.index': index },
                })),
                ...((node.data as any)?.inputPins || []).map((pin: any, index: number) => ({
                    id: `${node.id}-input-${index}`,
                    properties: { 'port.side': 'WEST', 'port.index': index },
                })),
                ...((node.data as any)?.nextPins || []).map((pin: any, index: number) => ({
                    id: `${node.id}-next-${index}`,
                    properties: { 'port.side': 'SOUTH', 'port.index': index },
                })),
                ...((node.data as any)?.outputPins || []).map((pin: any, index: number) => ({
                    id: `${node.id}-output-${index}`,
                    properties: { 'port.side': 'EAST', 'port.index': index },
                })),
            ],
        })),
        edges: connectedEdges.map((edge) => ({
            id: edge.id,
            sources: [edge.sourceHandle || `${edge.source}-next-0`],
            targets: [edge.targetHandle || `${edge.target}-trigger-0`],
        })),
    };

    try {
        const newGraph = await elk.layout(graph);
        const layoutedConnectedNodes = newGraph.children?.map((elkNode) => {
            const node = connectedNodes.find((n) => n.id === elkNode.id);
            if (!node) return null;

            return {
                ...node,
                position: { x: elkNode.x || 0, y: elkNode.y || 0 },
                data: {
                    ...node.data,
                    triggerPins: (node.data as any)?.triggerPins || [],
                    inputPins: (node.data as any)?.inputPins || [],
                    nextPins: (node.data as any)?.nextPins || [],
                    outputPins: (node.data as any)?.outputPins || [],
                },
            };
        }).filter(Boolean) as Node[] || connectedNodes;

        // Layout unattached nodes below the connected workflow
        const layoutedUnattachedNodes = layoutUnattachedNodes(unattachedNodes, layoutedConnectedNodes, 'LR');

        // Combine and return all nodes
        const allLayoutedNodes = [...layoutedConnectedNodes, ...layoutedUnattachedNodes];

        console.log('ELK layout completed:', {
            total: allLayoutedNodes.length,
            connected: layoutedConnectedNodes.length,
            unattached: layoutedUnattachedNodes.length
        });

        return allLayoutedNodes;
    } catch (error) {
        console.error('ELK layout failed:', error);
        return nodes;
    }
};

// Dagre layout configuration
export const getDagreLayout = (
    nodes: Node[],
    edges: Edge[],
    direction: 'TB' | 'LR' = 'LR'
) => {
    if (nodes.length === 0) return nodes;

    console.log('Starting Dagre layout with:', { nodes: nodes.length, edges: edges.length });

    // Find the Entry node
    const entryNode = nodes.find(node =>
        (node.data as any)?.nodeType === 'Entry' ||
        (node.data as any)?.label?.toLowerCase().includes('entry')
    ) || nodes[0];

    // Separate connected and unattached nodes
    const { connectedNodes, unattachedNodes } = separateConnectedAndUnattachedNodes(nodes, edges, entryNode);

    console.log('Dagre node separation:', {
        connected: connectedNodes.length,
        unattached: unattachedNodes.length
    });

    // Layout connected nodes with Dagre
    const connectedEdges = edges.filter(edge =>
        connectedNodes.some(node => node.id === edge.source) &&
        connectedNodes.some(node => node.id === edge.target)
    );

    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    dagreGraph.setGraph({
        rankdir: direction,
        nodesep: 100,
        ranksep: 180,
        edgesep: 20,
        marginx: 40,
        marginy: 40
    });

    // Set connected nodes
    connectedNodes.forEach((node) => {
        dagreGraph.setNode(node.id, { width: 200, height: 100 });
    });

    // Set connected edges
    connectedEdges.forEach((edge) => {
        dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    const layoutedConnectedNodes = connectedNodes.map((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        return {
            ...node,
            position: {
                x: nodeWithPosition.x - 100,
                y: nodeWithPosition.y - 50,
            },
            targetPosition: direction === 'LR' ? Position.Left : Position.Top,
            sourcePosition: direction === 'LR' ? Position.Right : Position.Bottom,
        };
    });

    // Layout unattached nodes below the connected workflow
    const layoutedUnattachedNodes = layoutUnattachedNodes(unattachedNodes, layoutedConnectedNodes, direction);

    // Combine and return all nodes
    const allLayoutedNodes = [...layoutedConnectedNodes, ...layoutedUnattachedNodes];

    console.log('Dagre layout completed:', {
        total: allLayoutedNodes.length,
        connected: layoutedConnectedNodes.length,
        unattached: layoutedUnattachedNodes.length
    });

    return allLayoutedNodes;
};

// Auto-layout function that tries ELK first, falls back to Dagre
export const autoLayout = async (nodes: Node[], edges: Edge[], direction: 'TB' | 'LR' = 'TB') => {
    try {
        // Try ELK first for better layout
        return await getELKLayout(nodes, edges);
    } catch (error) {
        console.warn('ELK layout failed, falling back to Dagre:', error);
        // Fall back to Dagre
        return getDagreLayout(nodes, edges, direction);
    }
};

// Smart auto layout that properly separates connected and unattached nodes
export const getSmartAutoLayout = (nodes: Node[], edges: Edge[], direction: 'TB' | 'LR' = 'LR') => {
    if (nodes.length === 0) return nodes;

    console.log('Starting smart auto layout with:', { nodes: nodes.length, edges: edges.length });

    // Find the Entry node (or first node if no Entry node)
    const entryNode = nodes.find(node =>
        (node.data as any)?.nodeType === 'Entry' ||
        (node.data as any)?.label?.toLowerCase().includes('entry')
    ) || nodes[0];

    if (!entryNode) return nodes;

    console.log('Entry node found:', entryNode.id, entryNode.data?.label);

    // Separate connected and unattached nodes
    const { connectedNodes, unattachedNodes } = separateConnectedAndUnattachedNodes(nodes, edges, entryNode);

    console.log('Node separation:', {
        connected: connectedNodes.length,
        unattached: unattachedNodes.length
    });

    // Layout connected nodes in a proper flow
    const layoutedConnectedNodes = layoutConnectedNodes(connectedNodes, edges, direction);

    // Layout unattached nodes below the connected workflow
    const layoutedUnattachedNodes = layoutUnattachedNodes(unattachedNodes, layoutedConnectedNodes, direction);

    // Combine and return all nodes
    const allLayoutedNodes = [...layoutedConnectedNodes, ...layoutedUnattachedNodes];

    console.log('Layout completed:', {
        total: allLayoutedNodes.length,
        connected: layoutedConnectedNodes.length,
        unattached: layoutedUnattachedNodes.length
    });

    return allLayoutedNodes;
};

// Separate nodes into connected (part of main workflow) and unattached
function separateConnectedAndUnattachedNodes(nodes: Node[], edges: Edge[], entryNode: Node) {
    const connectedNodeIds = new Set<string>();
    const visited = new Set<string>();

    // BFS from entry node to find all connected nodes
    const queue = [entryNode.id];
    connectedNodeIds.add(entryNode.id);

    while (queue.length > 0) {
        const currentNodeId = queue.shift()!;
        if (visited.has(currentNodeId)) continue;
        visited.add(currentNodeId);

        // Find all nodes connected from this node
        const outgoingEdges = edges.filter(edge => edge.source === currentNodeId);
        outgoingEdges.forEach(edge => {
            if (!connectedNodeIds.has(edge.target)) {
                connectedNodeIds.add(edge.target);
                queue.push(edge.target);
            }
        });

        // Find all nodes connected to this node
        const incomingEdges = edges.filter(edge => edge.target === currentNodeId);
        incomingEdges.forEach(edge => {
            if (!connectedNodeIds.has(edge.source)) {
                connectedNodeIds.add(edge.source);
                queue.push(edge.source);
            }
        });
    }

    const connectedNodes = nodes.filter(node => connectedNodeIds.has(node.id));
    const unattachedNodes = nodes.filter(node => !connectedNodeIds.has(node.id));

    return { connectedNodes, unattachedNodes };
}

// Layout connected nodes in proper columnar structure like the wireframe
function layoutConnectedNodes(nodes: Node[], edges: Edge[], direction: 'TB' | 'LR') {
    if (nodes.length === 0) return nodes;

    // Find entry node
    const entryNode = nodes.find(node =>
        (node.data as any)?.nodeType === 'Entry' ||
        (node.data as any)?.label?.toLowerCase().includes('entry')
    ) || nodes[0];

    // Find response node (should be in its own column at the far right)
    const responseNode = nodes.find(node =>
        (node.data as any)?.nodeType === 'Response' ||
        (node.data as any)?.label?.toLowerCase().includes('response')
    );

    console.log('Entry node:', entryNode.id, 'Response node:', responseNode?.id);

    // Create adjacency list
    const adjacencyList = new Map<string, string[]>();
    const reverseAdjacencyList = new Map<string, string[]>();
    nodes.forEach(node => {
        adjacencyList.set(node.id, []);
        reverseAdjacencyList.set(node.id, []);
    });

    edges.forEach(edge => {
        const connections = adjacencyList.get(edge.source) || [];
        connections.push(edge.target);
        adjacencyList.set(edge.source, connections);

        const reverseConnections = reverseAdjacencyList.get(edge.target) || [];
        reverseConnections.push(edge.source);
        reverseAdjacencyList.set(edge.target, reverseConnections);
    });

    // Assign columns using BFS from entry node
    const columns = new Map<string, number>();
    const columnGroups = new Map<number, string[]>();
    const visited = new Set<string>();
    const queue = [{ nodeId: entryNode.id, column: 0 }];

    while (queue.length > 0) {
        const { nodeId, column } = queue.shift()!;

        if (visited.has(nodeId)) continue;
        visited.add(nodeId);

        columns.set(nodeId, column);
        if (!columnGroups.has(column)) {
            columnGroups.set(column, []);
        }
        columnGroups.get(column)!.push(nodeId);

        // Add connected nodes to queue
        const connections = adjacencyList.get(nodeId) || [];
        connections.forEach(connectedId => {
            if (!visited.has(connectedId)) {
                queue.push({ nodeId: connectedId, column: column + 1 });
            }
        });
    }

    // Ensure response node is in its OWN column at the far right (never shared)
    if (responseNode && columns.has(responseNode.id)) {
        const currentResponseColumn = columns.get(responseNode.id) || 0;
        const maxColumn = Math.max(...Array.from(columns.values()));

        // Always move response node to a new column to the rightmost side
        const newResponseColumn = maxColumn + 1;
        const oldColumn = columnGroups.get(currentResponseColumn);
        if (oldColumn) {
            const index = oldColumn.indexOf(responseNode.id);
            if (index > -1) {
                oldColumn.splice(index, 1);
            }
        }

        columns.set(responseNode.id, newResponseColumn);
        if (!columnGroups.has(newResponseColumn)) {
            columnGroups.set(newResponseColumn, []);
        }
        columnGroups.get(newResponseColumn)!.push(responseNode.id);
    }

    // Handle any remaining nodes
    nodes.forEach(node => {
        if (!columns.has(node.id)) {
            const maxColumn = Math.max(...Array.from(columns.values()), -1);
            columns.set(node.id, maxColumn + 1);
            if (!columnGroups.has(maxColumn + 1)) {
                columnGroups.set(maxColumn + 1, []);
            }
            columnGroups.get(maxColumn + 1)!.push(node.id);
        }
    });

    // Calculate positions with columnar structure
    const columnSpacing = 280; // Spacing between columns
    const nodeSpacing = 180; // Spacing between nodes in the same column
    const baseTop = 120; // Base Y offset to avoid negative coordinates and stacking
    // Determine tallest column to compute a global vertical center row
    const columnHeights = Array.from(columnGroups.values()).map(list => list.length);
    const maxRows = columnHeights.length ? Math.max(...columnHeights) : 1;
    const centerRowIndex = Math.floor((maxRows - 1) / 2);
    const nodeWidth = 200;
    const nodeHeight = 100;

    return nodes.map(node => {
        const column = columns.get(node.id) || 0;
        const columnNodes = columnGroups.get(column) || [];
        const nodeIndex = columnNodes.indexOf(node.id);

        // Calculate position based on direction
        let x, y;
        if (direction === 'LR') {
            x = column * columnSpacing;
            // Center each column relative to the tallest column
            const thisCount = columnNodes.length || 1;
            const thisHalf = Math.floor((thisCount - 1) / 2);
            const startIndex = centerRowIndex - thisHalf; // where this column should start
            y = baseTop + (startIndex + nodeIndex) * nodeSpacing;
        } else {
            x = nodeIndex * nodeSpacing;
            y = column * columnSpacing;
        }

        // Special positioning for entry node (center it vertically)
        if (node.id === entryNode.id) {
            // Slightly raise entry for visual emphasis
            y = baseTop;
        }

        // Special positioning for response node (center it vertically in its column)
        if (responseNode && node.id === responseNode.id) {
            // Keep response node roughly centered relative to its column items (often single node)
            // but ensure visible (no overlap)
            y = baseTop + Math.min(nodeIndex, 1) * nodeSpacing;
        }

        return {
            ...node,
            position: {
                x: Math.max(0, x),
                y: Math.max(0, y)
            }
        };
    });
}

// Layout unattached nodes below the main workflow with columnar spacing
function layoutUnattachedNodes(unattachedNodes: Node[], connectedNodes: Node[], direction: 'TB' | 'LR') {
    if (unattachedNodes.length === 0) return [];

    // Find the bounds of connected nodes
    const connectedBounds = getNodeBounds(connectedNodes);

    // Calculate starting position for unattached nodes
    const nodeSpacing = 180; // Match the columnar spacing
    const columnSpacing = 280; // Match the column spacing
    const nodeWidth = 200;
    const nodeHeight = 100;
    const margin = 120; // Margin from connected nodes

    let startX, startY;
    if (direction === 'LR') {
        startX = 0; // Start from left
        startY = connectedBounds.maxY + margin; // Below connected nodes
    } else {
        startX = connectedBounds.maxX + margin; // To the right of connected nodes
        startY = 0; // Start from top
    }

    return unattachedNodes.map((node, index) => {
        let x, y;
        if (direction === 'LR') {
            // Arrange in columns like the main workflow
            const column = Math.floor(index / 3); // 3 nodes per column
            const nodeInColumn = index % 3;
            x = startX + column * columnSpacing;
            y = startY + nodeInColumn * nodeSpacing;
        } else {
            const column = Math.floor(index / 3);
            const nodeInColumn = index % 3;
            x = startX + nodeInColumn * nodeSpacing;
            y = startY + column * columnSpacing;
        }

        return {
            ...node,
            position: {
                x: Math.max(0, x),
                y: Math.max(0, y)
            }
        };
    });
}

// Helper function to get bounds of a group of nodes
function getNodeBounds(nodes: Node[]) {
    if (nodes.length === 0) {
        return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
    }

    const positions = nodes.map(node => node.position);
    const minX = Math.min(...positions.map(p => p.x));
    const minY = Math.min(...positions.map(p => p.y));
    const maxX = Math.max(...positions.map(p => p.x + 200)); // Assuming 200px width
    const maxY = Math.max(...positions.map(p => p.y + 100)); // Assuming 100px height

    return { minX, minY, maxX, maxY };
}

