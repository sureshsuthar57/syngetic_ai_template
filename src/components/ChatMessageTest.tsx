import React from 'react';
import MessageContent from './MessageContent';
import { ApiMessage } from '@/services/chatService';

// Sample message with chart metadata (based on your example)
const sampleMessageWithChart: ApiMessage = {
    id: "message_4d3befcb-17b9-4ac3-b1dc-7d253a6b4db2",
    content: "Here is a chart representing the quantities of different fruits:\n\n- Apple: 17\n- Banana: 8\n- Cherry: 25\n- Mango: 12\n- Grape: 20\n\nIf you want a chart with different data or style, let me know!",
    role: "assistant",
    conversation_id: "fddbefe8-1f7f-413f-87c9-9b48da11720e",
    created_at: 1757576757.740835,
    response_id: "resp_68c27e34729c819492ac311472c043c0044d09a809b7dcdf",
    type: "message",
    metadata: [
        {
            data: {
                chart: {
                    type: "column"
                },
                plotOptions: {
                    column: {
                        stacking: "normal"
                    }
                },
                series: [
                    {
                        data: [17, 8, 25, 12, 20],
                        name: "Fruits"
                    }
                ],
                title: {
                    align: "left",
                    text: "Random Chart"
                },
                xAxis: {
                    categories: ["Apple", "Banana", "Cherry", "Mango", "Grape"],
                    crosshair: "crosshair"
                },
                yAxis: {
                    title: {
                        text: "Amount"
                    }
                }
            },
            type: "chart"
        },
        null
    ]
};

// Sample message without chart metadata but with table data (like Image 2)
const sampleMessageWithTableData: ApiMessage = {
    id: "message_456",
    content: "Here is a column chart representing the quantities of different fruits:\n\n| Fruit | Amount |\n|-------|--------|\n| Apple | 17 |\n| Banana | 8 |\n| Cherry | 25 |\n| Mango | 12 |\n| Grape | 20 |\n\nIf you're viewing this in an interface that supports chart rendering, you should see a column chart titled \"Random Chart\" with each fruit's amount visually displayed as bars. If you need a chart with other data or a different style, let me know your preferences!",
    role: "assistant",
    conversation_id: "test-conversation",
    created_at: Date.now() / 1000,
    type: "message"
};

// Sample message without chart metadata
const sampleMessageWithoutChart: ApiMessage = {
    id: "message_123",
    content: "This is a regular message without any chart data. It should render normally with just text content.",
    role: "assistant",
    conversation_id: "test-conversation",
    created_at: Date.now() / 1000,
    type: "message"
};

const ChatMessageTest: React.FC = () => {
    return (
        <div className="p-6 space-y-6 bg-slate-900 min-h-screen">
            <h1 className="text-2xl font-bold text-white mb-6">Chat Message Chart Rendering Test</h1>

            {/* Test message with chart */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message with Chart Data</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={sampleMessageWithChart} />
                </div>
            </div>

            {/* Test message with table data (should render as chart) */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message with Table Data (Should Render as Chart)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={sampleMessageWithTableData} />
                </div>
            </div>

            {/* Test message without chart */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message without Chart Data</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={sampleMessageWithoutChart} />
                </div>
            </div>

            {/* Raw metadata display */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Raw Chart Metadata</h2>
                <pre className="text-sm text-slate-300 bg-slate-700 p-4 rounded-lg overflow-auto">
                    {JSON.stringify(sampleMessageWithChart.metadata, null, 2)}
                </pre>
            </div>
        </div>
    );
};

export default ChatMessageTest;
