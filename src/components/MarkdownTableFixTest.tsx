import React from 'react';
import MessageContent from './MessageContent';
import { ApiMessage } from '@/services/chatService';

const MarkdownTableFixTest: React.FC = () => {
    // Test message with markdown table that should be fixed
    const testMessage: ApiMessage = {
        id: 'test-markdown-fix',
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
            <h1 className="text-2xl font-bold text-white mb-6">Markdown Table Fix Test</h1>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message with Markdown Table (Should be Fixed)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={testMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Expected Results</h2>
                <div className="bg-slate-700 rounded-lg p-4 text-white">
                    <ul className="list-disc list-inside space-y-2 ml-4">
                        <li>✅ Markdown table should render as HTML table (not show as raw text)</li>
                        <li>✅ No duplicate display of the table</li>
                        <li>✅ Header separator line should NOT appear as a data row</li>
                        <li>✅ Table should have proper styling with theme support</li>
                        <li>✅ Only the rendered table should be visible, not the markdown code</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default MarkdownTableFixTest;
