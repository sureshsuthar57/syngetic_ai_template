export interface NodeField {
    id: string;
    label: string;
    type: 'SingleLine' | 'SingleSelect' | 'Text' | 'Number' | 'Boolean';
    width: string;
    options?: string[];
}

export interface NodePin {
    name: string;
}

export interface NodePins {
    input_pins: NodePin[];
    next_pins: NodePin[];
    output_pins: NodePin[];
    trigger_pins: NodePin[];
}

export interface NodeTypeDefinition {
    id: string;
    name: string;
    description: string;
    module: string;
    fields: NodeField[];
    pins: NodePins;
}

