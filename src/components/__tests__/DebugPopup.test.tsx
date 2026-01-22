import React from 'react';
import { render, screen } from '@testing-library/react';
import DebugPopup from '../DebugPopup';

describe('DebugPopup', () => {
    const mockProps = {
        isOpen: true,
        onClose: jest.fn(),
        nodeId: 'test-node-1',
        nodeData: { label: 'Test Node' },
        pinValues: {
            'input-1': 'test value',
            'input-2': null,
            'input-3': { nested: 'object' }
        },
        position: { x: 100, y: 100 }
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('renders when open with node data', () => {
        render(<DebugPopup {...mockProps} />);

        expect(screen.getByText('Debug Values')).toBeInTheDocument();
        expect(screen.getByText('Node: Test Node')).toBeInTheDocument();
        expect(screen.getByText('input-1')).toBeInTheDocument();
        expect(screen.getByText('input-2')).toBeInTheDocument();
        expect(screen.getByText('input-3')).toBeInTheDocument();
    });

    it('does not render when closed', () => {
        render(<DebugPopup {...mockProps} isOpen={false} />);

        expect(screen.queryByText('Debug Values')).not.toBeInTheDocument();
    });

    it('shows "No debug values" when pinValues is empty', () => {
        render(<DebugPopup {...mockProps} pinValues={{}} />);

        expect(screen.getByText('No debug values')).toBeInTheDocument();
    });

    it('formats different value types correctly', () => {
        render(<DebugPopup {...mockProps} />);

        // String value
        expect(screen.getByText('test value')).toBeInTheDocument();

        // Null value
        expect(screen.getByText('null')).toBeInTheDocument();

        // Object value (should be JSON stringified)
        expect(screen.getByText(/"nested": "object"/)).toBeInTheDocument();
    });

    it('calls onClose when close button is clicked', () => {
        render(<DebugPopup {...mockProps} />);

        const closeButton = screen.getByRole('button');
        closeButton.click();

        expect(mockProps.onClose).toHaveBeenCalledTimes(1);
    });

    it('renders with correct positioning', () => {
        render(<DebugPopup {...mockProps} />);

        const popup = screen.getByText('Debug Values').closest('.absolute');
        expect(popup).toHaveStyle({
            left: '100px',
            top: '100px'
        });
    });
});
