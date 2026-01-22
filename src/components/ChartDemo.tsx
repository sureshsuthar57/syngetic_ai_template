import React from 'react';
import ChartRenderer from './ChartRenderer';
import { extractChartDataFromResponse } from '@/utils/chartUtils';

// Sample response data from your example
const sampleResponse = {
    "response_id": "resp_68c27e34729c819492ac311472c043c0044d09a809b7dcdf",
    "responses": [
        {
            "content": "Here is a chart representing the quantities of different fruits:\n\n- Apple: 17\n- Banana: 8\n- Cherry: 25\n- Mango: 12\n- Grape: 20\n\nIf you want a chart with different data or style, let me know!",
            "conversation_id": "fddbefe8-1f7f-413f-87c9-9b48da11720e",
            "created_at": 1757576757.740835,
            "id": "message_4d3befcb-17b9-4ac3-b1dc-7d253a6b4db2",
            "log_ids": [
                "log_19dfd1e5-c025-492b-937b-e4c1632fd1ae"
            ],
            "metadata": [
                {
                    "data": {
                        "chart": {
                            "type": "column"
                        },
                        "plotOptions": {
                            "column": {
                                "stacking": "normal"
                            }
                        },
                        "series": [
                            {
                                "data": [
                                    17,
                                    8,
                                    25,
                                    12,
                                    20
                                ],
                                "name": "Fruits"
                            }
                        ],
                        "title": {
                            "align": "left",
                            "text": "Random Chart"
                        },
                        "xAxis": {
                            "categories": [
                                "Apple",
                                "Banana",
                                "Cherry",
                                "Mango",
                                "Grape"
                            ],
                            "crosshair": "crosshair"
                        },
                        "yAxis": {
                            "title": {
                                "text": "Amount"
                            }
                        }
                    },
                    "type": "chart"
                },
                null
            ],
            "response_id": "resp_68c27e34729c819492ac311472c043c0044d09a809b7dcdf",
            "role": "assistant",
            "type": "message"
        }
    ]
};

const ChartDemo: React.FC = () => {
    const chartData = extractChartDataFromResponse(sampleResponse);

    if (!chartData) {
        return (
            <div className="p-4 bg-slate-800 rounded-lg">
                <p className="text-slate-400">No chart data found in response</p>
            </div>
        );
    }

    return (
        <div className="p-4 space-y-4">
            <h2 className="text-xl font-semibold text-white mb-4">Chart Demo</h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Column Chart */}
                <ChartRenderer
                    chartData={chartData}
                    className="w-full"
                />

                {/* Line Chart */}
                <ChartRenderer
                    chartData={{
                        ...chartData,
                        type: 'line'
                    }}
                    className="w-full"
                />

                {/* Area Chart */}
                <ChartRenderer
                    chartData={{
                        ...chartData,
                        type: 'area'
                    }}
                    className="w-full"
                />

                {/* Pie Chart */}
                <ChartRenderer
                    chartData={{
                        ...chartData,
                        type: 'pie'
                    }}
                    className="w-full"
                />

                {/* Donut Chart */}
                <ChartRenderer
                    chartData={{
                        ...chartData,
                        type: 'donut'
                    }}
                    className="w-full"
                />

                {/* Radial Chart */}
                <ChartRenderer
                    chartData={{
                        ...chartData,
                        type: 'radial'
                    }}
                    className="w-full"
                />

                {/* Composed Chart */}
                <ChartRenderer
                    chartData={{
                        ...chartData,
                        type: 'composed'
                    }}
                    className="w-full"
                />
            </div>

            <div className="mt-4 p-4 bg-slate-700 rounded-lg">
                <h3 className="text-lg font-medium text-white mb-2">Chart Data:</h3>
                <pre className="text-sm text-slate-300 overflow-auto">
                    {JSON.stringify(chartData, null, 2)}
                </pre>
            </div>
        </div>
    );
};

export default ChartDemo;
