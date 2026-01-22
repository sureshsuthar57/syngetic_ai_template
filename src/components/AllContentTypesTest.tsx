import React from 'react';
import MessageContent from './MessageContent';
import { ApiMessage } from '@/services/chatService';

const AllContentTypesTest: React.FC = () => {
    // Test message with all content types
    const allContentMessage: ApiMessage = {
        id: 'test-all-content',
        content: `Here's a comprehensive test of all content types:

**Bold text** and regular text should both work.

This is a paragraph with multiple lines.
It should preserve line breaks and formatting.

Here's an ordered list:
1. First item with **bold text**
2. Second item with regular text
3. Third item

Here's an unordered list:
- Bullet point one
- Bullet point two with **bold text**
- Another bullet point

Here's some HTML code:

\`\`\`html
<!DOCTYPE html>
<html>
<head>
    <title>Test Page</title>
</head>
<body>
    <h1>Hello World</h1>
</body>
</html>
\`\`\`

Here's a JavaScript code block:

\`\`\`javascript
function greetUser(name) {
    return \`Hello, \${name}!\`;
}

// Usage example
const message = greetUser("World");
\`\`\`

Here's a markdown table:

| Name | Age | City |
|------|-----|------|
| John | 25 | NYC |
| Jane | 30 | LA |

And here's some more **bold text** and regular text to finish.

This should test all the content rendering capabilities!`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    // Test message with just text and lists
    const textOnlyMessage: ApiMessage = {
        id: 'test-text-only',
        content: `This is a simple text message.

It has multiple paragraphs.

Here's a list:
1. First item
2. Second item
3. Third item

And some **bold text** and regular text.

That's it!`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    return (
        <div className="p-6 space-y-6 bg-slate-900 min-h-screen">
            <h1 className="text-2xl font-bold text-white mb-6">All Content Types Test</h1>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">All Content Types (Text, Lists, Code, Tables)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={allContentMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Text Only (Lists and Formatting)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={textOnlyMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Expected Results</h2>
                <div className="bg-slate-700 rounded-lg p-4 text-white">
                    <ul className="list-disc list-inside space-y-2 ml-4">
                        <li>✅ Regular text should be visible and properly formatted</li>
                        <li>✅ **Bold text** should be rendered with bold styling</li>
                        <li>✅ Ordered lists (1. 2. 3.) should render as numbered lists</li>
                        <li>✅ Unordered lists (- bullet points) should render as bullet lists</li>
                        <li>✅ HTML code blocks should be visible with syntax highlighting</li>
                        <li>✅ JavaScript code blocks should be visible with syntax highlighting</li>
                        <li>✅ Markdown tables should render as HTML tables</li>
                        <li>✅ All content types should work together in one message</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default AllContentTypesTest;
