import React from 'react';
import ChartDemo from '@/components/ChartDemo';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface ChartTestPageProps {
    onBack: () => void;
}

const ChartTestPage: React.FC<ChartTestPageProps> = ({ onBack }) => {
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
                    <h1 className="text-xl font-semibold">Chart Rendering Test</h1>
                </div>
            </div>

            {/* Content */}
            <div className="p-6">
                <ChartDemo />
            </div>
        </div>
    );
};

export default ChartTestPage;

