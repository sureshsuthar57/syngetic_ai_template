import React from 'react';
import MessageContent from './MessageContent';
import { ApiMessage } from '@/services/chatService';

const MarkdownTableTest: React.FC = () => {
    // Test message with markdown table
    const testMessage: ApiMessage = {
        id: 'test-markdown-table',
        content: `Of course! Here's the same table in Markdown format:

\`\`\`markdown
| Name | Age | Country |
|--------------|-----|---------|
| Jane Doe | 28 | USA |
| John Smith | 35 | Canada |
| Maria Garcia | 41 | Spain |
\`\`\`

Which renders as:

| Name | Age | Country |
|--------------|-----|---------|
| Jane Doe | 28 | USA |
| John Smith | 35 | Canada |
| Maria Garcia | 41 | Spain |

Let me know if you need a different table or anything else!`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    return (
        <div className="p-6 space-y-6 bg-slate-900 min-h-screen">
            <h1 className="text-2xl font-bold text-white mb-6">Markdown Table Rendering Test</h1>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message with Markdown Table</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={testMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Expected Result</h2>
                <div className="bg-slate-700 rounded-lg p-4 text-white">
                    <p className="mb-4">The markdown table should render as a proper HTML table with:</p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                        <li>Header row with "Name", "Age", "Country"</li>
                        <li>Three data rows with the correct data</li>
                        <li>Same styling as HTML tables</li>
                        <li>Proper borders and hover effects</li>
                        <li>Theme support (dark/light)</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default MarkdownTableTest;
