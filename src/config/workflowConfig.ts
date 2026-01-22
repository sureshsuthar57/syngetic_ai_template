import { API_CONFIG } from './env';

export const workflowConfig = {
    // API Configuration
    api: {
        baseUrl: API_CONFIG.BASE_URL,
        endpoints: {
            nodeTypes: '/workflow/node/types',
            workflows: '/workflow',
            saveWorkflow: '/workflow/save',
            loadWorkflow: '/workflow/load'
        },
        timeout: API_CONFIG.TIMEOUT,
        retries: 3
    },

    // Layout Configuration
    layout: {
        default: {
            algorithm: 'elk', // 'elk' | 'dagre'
            direction: 'TB', // 'TB' | 'LR'
            spacing: {
                nodeNode: 50,
                layerLayer: 100
            }
        },
        elk: {
            algorithm: 'layered',
            direction: 'DOWN',
            spacing: {
                nodeNode: 50,
                layerLayer: 100
            },
            edgeRouting: 'ORTHOGONAL'
        },
        dagre: {
            rankdir: 'TB',
            nodesep: 50,
            ranksep: 100,
            edgesep: 10
        }
    },

    // Node Configuration
    nodes: {
        defaultSize: {
            width: 200,
            height: 100
        },
        minSize: {
            width: 150,
            height: 80
        },
        maxSize: {
            width: 400,
            height: 300
        },
        colors: {
            trigger: '#ef4444', // Red
            input: '#3b82f6',   // Blue
            next: '#10b981',    // Green
            output: '#f59e0b'   // Orange
        }
    },

    // Edge Configuration
    edges: {
        defaultType: 'smoothstep',
        animated: true,
        style: {
            strokeWidth: 2,
            stroke: '#64748b'
        },
        markers: {
            type: 'arrow',
            width: 20,
            height: 20
        }
    },

    // UI Configuration
    ui: {
        palette: {
            width: 320,
            maxHeight: 'calc(100vh - 200px)'
        },
        properties: {
            width: 320
        },
        canvas: {
            backgroundColor: '#fafafa',
            grid: {
                size: 20,
                color: '#e4e4e7'
            }
        }
    },

    // Performance Configuration
    performance: {
        maxNodes: 1000,
        maxEdges: 2000,
        layoutTimeout: 10000,
        debounceDelay: 300
    },

    // Validation Configuration
    validation: {
        maxConnectionsPerPin: 10,
        allowSelfConnections: false,
        allowCycles: false,
        requiredFields: ['label', 'nodeTypeId']
    }
};

export default workflowConfig;

