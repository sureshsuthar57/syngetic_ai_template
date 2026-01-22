import React from 'react';
import MessageContent from './MessageContent';
import { ApiMessage } from '@/services/chatService';

const HtmlTableFromCodeBlockTest: React.FC = () => {
    // Test message with HTML table in code block (like the actual conversation)
    const htmlTableInCodeBlockMessage: ApiMessage = {
        id: 'test-html-table-codeblock',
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

    // Test message with just text (should work normally)
    const simpleTextMessage: ApiMessage = {
        id: 'test-simple-text',
        content: `Hello! How can I help you today?`,
        role: 'user',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    // Test message with gold price response (should work normally)
    const goldPriceMessage: ApiMessage = {
        id: 'test-gold-price',
        content: `I currently don't have access to real-time market data or web search. However, as of October 2025, **gold prices fluctuate daily** and are influenced by many global economic factors.

To get the exact, up-to-date gold price today, I recommend checking any of these reliable sources:

- [Kitco Gold Prices](https://www.kitco.com/gold-price-today-usa/)
- [Bloomberg Gold Spot Price](https://www.bloomberg.com/quote/XAUUSD:CUR)
- [Investing.com Gold Price](https://www.investing.com/commodities/gold)

As of the last known rates (October 2025, approximate and for reference only):
- **Gold (Spot Price) per ounce:** ~$1900 - $2000 USD

For precise and current pricing, please check the live charts from the sources above! If you need to display gold price data on your website, I can help you write code to integrate live price widgets or APIs. Just let me know!`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    return (
        <div className="p-6 space-y-6 bg-slate-900 min-h-screen">
            <h1 className="text-2xl font-bold text-white mb-6">HTML Table from Code Block Test</h1>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">HTML Table in Code Block (Should render as table)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={htmlTableInCodeBlockMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Simple Text Message (Should work normally)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={simpleTextMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Gold Price Response (Should work normally)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={goldPriceMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Expected Results</h2>
                <div className="bg-slate-700 rounded-lg p-4 text-white">
                    <ul className="list-disc list-inside space-y-2 ml-4">
                        <li>✅ HTML table in code block should render as actual HTML table</li>
                        <li>✅ Markdown table should also render as HTML table</li>
                        <li>✅ Simple text messages should display normally</li>
                        <li>✅ Complex text with links and formatting should work</li>
                        <li>✅ No duplicate tables or missing content</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default HtmlTableFromCodeBlockTest;
