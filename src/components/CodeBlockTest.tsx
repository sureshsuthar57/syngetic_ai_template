import React from 'react';
import MessageContent from './MessageContent';
import { ApiMessage } from '@/services/chatService';

const CodeBlockTest: React.FC = () => {
    // Test message with HTML code block (like the AI agent website)
    const htmlCodeMessage: ApiMessage = {
        id: 'test-html-code',
        content: `Absolutely! Below is a simple HTML webpage template for an **AI Agent website**. You can copy, customize, and expand it as needed.

\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Agent Solutions</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background: #f4f6f8;
            margin: 0;
            padding: 0;
        }
        header {
            background: #3a5fff;
            color: white;
            padding: 30px 0;
            text-align: center;
        }
    </style>
</head>
<body>
    <header>
        <h1>AI Agent Solutions</h1>
        <p>Smart, Reliable, Fast – Your AI Assistant for Everything</p>
    </header>
</body>
</html>
\`\`\`

**How to use:**
- Copy and paste the code above into a file with a \`.html\` extension (for example: \`index.html\`).
- Open it in your browser to see your AI Agent website in action!

Let me know if you'd like a custom color scheme, features, or more interactivity!`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    // Test message with JavaScript code block
    const jsCodeMessage: ApiMessage = {
        id: 'test-js-code',
        content: `Here's a simple JavaScript function:

\`\`\`javascript
function greetUser(name) {
    return \`Hello, \${name}! Welcome to our AI Agent platform.\`;
}

// Usage
const message = greetUser("John");
// message would be "Hello, John! Welcome to our AI Agent platform."
\`\`\`

This function creates a personalized greeting message.`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    return (
        <div className="p-6 space-y-6 bg-slate-900 min-h-screen">
            <h1 className="text-2xl font-bold text-white mb-6">Code Block Rendering Test</h1>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">HTML Code Block (Should be visible)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={htmlCodeMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">JavaScript Code Block (Should be visible)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={jsCodeMessage} />
                </div>
            </div>

            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Expected Results</h2>
                <div className="bg-slate-700 rounded-lg p-4 text-white">
                    <ul className="list-disc list-inside space-y-2 ml-4">
                        <li>✅ HTML code blocks should be visible with syntax highlighting</li>
                        <li>✅ JavaScript code blocks should be visible with syntax highlighting</li>
                        <li>✅ Code blocks should have proper styling (dark background, borders)</li>
                        <li>✅ Code should be properly formatted and readable</li>
                        <li>✅ No code blocks should be hidden or missing</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default CodeBlockTest;
