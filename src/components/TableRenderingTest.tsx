import React from 'react';
import MessageContent from './MessageContent';
import { ApiMessage } from '@/services/chatService';

const TableRenderingTest: React.FC = () => {
    // Test message with the exact HTML table from the user's example
    const testMessage: ApiMessage = {
        id: 'test-table-1',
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

    return (
        <div className="p-6 space-y-6 bg-slate-900 min-h-screen">
            <h1 className="text-2xl font-bold text-white mb-6">HTML Table Rendering Test</h1>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message with HTML Table</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={testMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Expected Result</h2>
                <div className="bg-slate-700 rounded-lg p-4 text-white">
                    <p className="mb-4">The HTML table should render as a proper table with:</p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                        <li>Proper borders and styling</li>
                        <li>Header row with "Name", "Age", "Country"</li>
                        <li>Three data rows with the correct data</li>
                        <li>Responsive design that works on different screen sizes</li>
                        <li>Dark/light theme support</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default TableRenderingTest;
