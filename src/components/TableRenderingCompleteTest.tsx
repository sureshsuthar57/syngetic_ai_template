import React from 'react';
import MessageContent from './MessageContent';
import { ApiMessage } from '@/services/chatService';

const TableRenderingCompleteTest: React.FC = () => {
    // Test message with HTML table in code block (like the first message)
    const htmlTableMessage: ApiMessage = {
        id: 'test-html-table',
        content: `Absolutely! Below is a simple example of an HTML table:

\`\`\`html
<table border="1">
  <tr>
    <th>Name</th>
    <th>Age</th>
    <th>Country</th>
  </tr>
  <tr>
    <td>Jane Doe</td>
    <td>28</td>
    <td>USA</td>
  </tr>
  <tr>
    <td>John Smith</td>
    <td>35</td>
    <td>Canada</td>
  </tr>
  <tr>
    <td>Maria Garcia</td>
    <td>41</td>
    <td>Spain</td>
  </tr>
</table>
\`\`\`

This will display a table like:

| Name        | Age | Country |
|-------------|-----|---------|
| Jane Doe    |  28 | USA     |
| John Smith  |  35 | Canada  |
| Maria Garcia|  41 | Spain   |

Let me know if you want a specific table structure or different data!`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    // Test message with markdown table (like the second message)
    const markdownTableMessage: ApiMessage = {
        id: 'test-markdown-table',
        content: `Of course! Here's the same table in **Markdown** format:

\`\`\`markdown
| Name         | Age | Country |
|--------------|-----|---------|
| Jane Doe     |  28 | USA     |
| John Smith   |  35 | Canada  |
| Maria Garcia |  41 | Spain   |
\`\`\`

Which renders as:

| Name         | Age | Country |
|--------------|-----|---------|
| Jane Doe     |  28 | USA     |
| John Smith   |  35 | Canada  |
| Maria Garcia |  41 | Spain   |

Let me know if you need a different table or anything else!`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    return (
        <div className="p-6 space-y-6 bg-slate-900 min-h-screen">
            <h1 className="text-2xl font-bold text-white mb-6">Complete Table Rendering Test</h1>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">HTML Table Message (Should show only markdown table)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={htmlTableMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Markdown Table Message (Should show only markdown table)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={markdownTableMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Expected Results</h2>
                <div className="bg-slate-700 rounded-lg p-4 text-white">
                    <ul className="list-disc list-inside space-y-2 ml-4">
                        <li>✅ No visible code block delimiters (```html, ```markdown)</li>
                        <li>✅ No duplicate tables (only one table per message)</li>
                        <li>✅ No raw markdown text (tables should be rendered as HTML)</li>
                        <li>✅ Code blocks should be completely hidden</li>
                        <li>✅ Only the final rendered table should be visible</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default TableRenderingCompleteTest;
