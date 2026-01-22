import React from 'react';
import { render, screen } from '@testing-library/react';
import MessageContent from '../MessageContent';
import { ApiMessage } from '@/services/chatService';

describe('HTML Rendering in MessageContent', () => {
    it('should render HTML table from code block', () => {
        const message: ApiMessage = {
            id: 'test-1',
            content: `Here's a table:

\`\`\`html
<table border="1">
<tr><th>Name</th><th>Age</th></tr>
<tr><td>Alice</td><td>30</td></tr>
</table>
\`\`\`

This should render as a table.`,
            role: 'assistant',
            created_at: Date.now() / 1000,
            type: 'message'
        };

        render(<MessageContent message={message} />);

        // Check if table elements are rendered
        expect(screen.getByText('Name')).toBeInTheDocument();
        expect(screen.getByText('Alice')).toBeInTheDocument();
    });

    it('should render inline HTML table', () => {
        const message: ApiMessage = {
            id: 'test-2',
            content: `Here's a table: <table border="1"><tr><th>Product</th><th>Price</th></tr><tr><td>Laptop</td><td>$999</td></tr></table>`,
            role: 'assistant',
            created_at: Date.now() / 1000,
            type: 'message'
        };

        render(<MessageContent message={message} />);

        // Check if table elements are rendered
        expect(screen.getByText('Product')).toBeInTheDocument();
        expect(screen.getByText('Laptop')).toBeInTheDocument();
    });

    it('should sanitize dangerous HTML', () => {
        const message: ApiMessage = {
            id: 'test-3',
            content: `Here's a table with script: <table><tr><td>Test</td></tr></table><script>alert('xss')</script>`,
            role: 'assistant',
            created_at: Date.now() / 1000,
            type: 'message'
        };

        render(<MessageContent message={message} />);

        // Check if table is rendered but script is not
        expect(screen.getByText('Test')).toBeInTheDocument();
        expect(screen.queryByText("alert('xss')")).not.toBeInTheDocument();
    });
});
