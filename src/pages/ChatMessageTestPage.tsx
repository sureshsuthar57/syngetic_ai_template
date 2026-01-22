import React from 'react';
import ChatMessageTest from '@/components/ChatMessageTest';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface ChatMessageTestPageProps {
    onBack: () => void;
}

const ChatMessageTestPage: React.FC<ChatMessageTestPageProps> = ({ onBack }) => {
    return (
        <div className="min-h-screen bg-slate-900 text-white">
            {/* Header */}
            <div className="bg-slate-800 border-b border-slate-700 px-6 py-4">
                <div className="flex items-center space-x-4">
                    <Button
                        variant="ghost"
                        onClick={onBack}
                        className="text-slate-300 hover:text-white hover:bg-slate-700"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back
                    </Button>
                    <h1 className="text-xl font-semibold">Chat Message Chart Test</h1>
                </div>
            </div>

            {/* Content */}
            <ChatMessageTest />
        </div>
    );
};

export default ChatMessageTestPage;

