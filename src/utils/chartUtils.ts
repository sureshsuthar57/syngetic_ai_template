import { ChartData } from '@/components/ChartRenderer';

export interface ChatResponse {
    response_id: string;
    responses: Array<{
        content: string;
        conversation_id: string;
        created_at: number;
        id: string;
        log_ids: string[];
        metadata: Array<{
            data?: {
                chart?: {
                    type: string;
                };
                plotOptions?: {
                    column?: {
                        stacking?: string;
                    };
                };
                series?: Array<{
                    data: number[];
                    name: string;
                }>;
                title?: {
                    align?: string;
                    text: string;
                };
                xAxis?: {
                    categories: string[];
                    crosshair?: string;
                };
                yAxis?: {
                    title?: {
                        text: string;
                    };
                };
            };
            type?: string;
        } | null>;
        response_id: string;
        role: string;
        type: string;
    }>;
}

/**
 * Extracts chart data from a chat response
 * @param response - The chat response object
 * @returns ChartData object or null if no chart data found
 */
export function extractChartDataFromResponse(response: ChatResponse): ChartData | null {
    if (!response.responses || response.responses.length === 0) {
        return null;
    }

    // Find the first response with chart metadata
    const responseWithChart = response.responses.find(resp =>
        resp.metadata && resp.metadata.some(meta => meta?.type === 'chart')
    );

    if (!responseWithChart) {
        return null;
    }

    // Find the chart metadata
    const chartMetadata = responseWithChart.metadata?.find(meta => meta?.type === 'chart');

    if (!chartMetadata?.data) {
        return null;
    }

    const chartConfig = chartMetadata.data;

    // Map the chart type
    let chartType: 'column' | 'line' | 'pie' | 'area' | 'donut' | 'radial' | 'composed' = 'column';
    switch (chartConfig.chart?.type) {
        case 'line':
            chartType = 'line';
            break;
        case 'pie':
            chartType = 'pie';
            break;
        case 'area':
            chartType = 'area';
            break;
        case 'donut':
            chartType = 'donut';
            break;
        case 'radial':
            chartType = 'radial';
            break;
        case 'composed':
            chartType = 'composed';
            break;
        default:
            chartType = 'column';
    }

    // Build the chart data object
    const chartData: ChartData = {
        type: chartType,
        title: chartConfig.title ? {
            text: chartConfig.title.text,
            align: (chartConfig.title.align as 'left' | 'center' | 'right') || 'left'
        } : undefined,
        xAxis: chartConfig.xAxis ? {
            categories: chartConfig.xAxis.categories || [],
            title: chartConfig.xAxis.crosshair ? 'Category' : undefined
        } : undefined,
        yAxis: chartConfig.yAxis ? {
            title: chartConfig.yAxis.title
        } : undefined,
        series: chartConfig.series || [],
        plotOptions: chartConfig.plotOptions
    };

    return chartData;
}

/**
 * Extracts chart data from a single message
 * @param message - The message object with metadata
 * @returns ChartData object or null if no chart data found
 */
export function extractChartDataFromMessage(message: any): ChartData | null {
    if (!message.metadata || !Array.isArray(message.metadata)) {
        return null;
    }

    // Find chart metadata
    const chartMetadata = message.metadata.find((meta: any) => meta?.type === 'chart');

    if (!chartMetadata?.data) {
        return null;
    }

    const chartConfig = chartMetadata.data;

    // Map the chart type
    let chartType: 'column' | 'line' | 'pie' | 'area' | 'donut' | 'radial' | 'composed' = 'column';
    switch (chartConfig.chart?.type) {
        case 'line':
            chartType = 'line';
            break;
        case 'pie':
            chartType = 'pie';
            break;
        case 'area':
            chartType = 'area';
            break;
        case 'donut':
            chartType = 'donut';
            break;
        case 'radial':
            chartType = 'radial';
            break;
        case 'composed':
            chartType = 'composed';
            break;
        default:
            chartType = 'column';
    }

    // Build the chart data object
    const chartData: ChartData = {
        type: chartType,
        title: chartConfig.title ? {
            text: chartConfig.title.text,
            align: (chartConfig.title.align as 'left' | 'center' | 'right') || 'left'
        } : undefined,
        xAxis: chartConfig.xAxis ? {
            categories: chartConfig.xAxis.categories || [],
            title: chartConfig.xAxis.crosshair ? 'Category' : undefined
        } : undefined,
        yAxis: chartConfig.yAxis ? {
            title: chartConfig.yAxis.title
        } : undefined,
        series: chartConfig.series || [],
        plotOptions: chartConfig.plotOptions
    };

    return chartData;
}

/**
 * Parses chart data from a simple text response
 * @param content - The text content that might contain chart data
 * @returns ChartData object or null if no chart data found
 */
export function parseChartDataFromText(content: string): ChartData | null {
    // Skip if content contains HTML code blocks or CSS - these are not chart data
    if (content.includes('```html') || content.includes('<!DOCTYPE') || content.includes('<html') ||
        content.includes('font-size') || content.includes('padding:') || content.includes('margin:') ||
        content.includes('background:') || content.includes('color:') || content.includes('border:')) {
        return null;
    }

    // Look for explicit chart indicators
    const hasChartKeywords = /(?:chart|graph|data visualization|bar chart|pie chart|line chart)/i.test(content);
    if (!hasChartKeywords) {
        return null;
    }

    // Pattern 1: "Apple: 17", "Banana: 8", etc. (but not CSS properties)
    const dataPattern = /^([^:]+):\s*(\d+)$/gm;
    const matches = Array.from(content.matchAll(dataPattern));

    // Pattern 2: Markdown table format
    const tablePattern = /\|([^|]+)\|([^|]+)\|/g;
    const tableMatches = Array.from(content.matchAll(tablePattern));

    // Pattern 3: Bullet points with data
    const bulletPattern = /^[-*]\s*([^:]+):\s*(\d+)$/gm;
    const bulletMatches = Array.from(content.matchAll(bulletPattern));

    // Pattern 4: Text-based bar chart with dates and Unicode block characters (█)
    // Format: "2025-10-01 | ████████" or similar
    const barChartPattern = /^(\d{4}-\d{2}-\d{2})\s*\|\s*([█\u2588]+)/gm;
    const barChartMatches = Array.from(content.matchAll(barChartPattern));

    let categories: string[] = [];
    let values: number[] = [];
    let chartTitle = 'Data Chart';

    // Try to extract title from content
    // Look for patterns like "bar chart representation of X" or "chart of X"
    const titleMatch = content.match(/(?:bar chart|chart|graph|data visualization)\s+(?:representation|representing|showing|of)\s+([^:.\n]+?)(?:\s*\(|$)/i);
    if (titleMatch) {
        chartTitle = titleMatch[1].trim();
    } else {
        // Fallback: look for simpler patterns
        const simpleTitleMatch = content.match(/(?:chart|graph)\s+of\s+([^:.\n]+)/i);
        if (simpleTitleMatch) {
            chartTitle = simpleTitleMatch[1].trim();
        }
    }

    // Use the first pattern that has data
    if (barChartMatches.length >= 2) {
        // Pattern 4: Text-based bar chart with dates and block characters
        barChartMatches.forEach(match => {
            const date = match[1].trim();
            const blocks = match[2];
            // Count the number of block characters (█ or \u2588)
            const blockCount = (blocks.match(/[█\u2588]/g) || []).length;
            
            if (date && blockCount > 0) {
                categories.push(date);
                values.push(blockCount);
            }
        });
    } else if (matches.length >= 2) {
        matches.forEach(match => {
            const category = match[1].trim();
            const value = parseInt(match[2], 10);
            // Filter out CSS-like properties
            if (!category.includes('px') && !category.includes('rem') && !category.includes('em') &&
                !category.includes('color') && !category.includes('font') && !category.includes('padding') &&
                !category.includes('margin') && !category.includes('background') && !category.includes('border')) {
                categories.push(category);
                values.push(value);
            }
        });
    } else if (tableMatches.length >= 2) {
        // Skip header row if it exists
        const startIndex = tableMatches[0][1].toLowerCase().includes('fruit') ||
            tableMatches[0][1].toLowerCase().includes('name') ? 1 : 0;

        for (let i = startIndex; i < tableMatches.length; i++) {
            const match = tableMatches[i];
            const category = match[1].trim();
            const value = match[2].trim();

            if (category && !isNaN(parseInt(value))) {
                categories.push(category);
                values.push(parseInt(value));
            }
        }
    } else if (bulletMatches.length >= 2) {
        bulletMatches.forEach(match => {
            const category = match[1].trim();
            const value = parseInt(match[2], 10);
            // Filter out CSS-like properties
            if (!category.includes('px') && !category.includes('rem') && !category.includes('em') &&
                !category.includes('color') && !category.includes('font') && !category.includes('padding') &&
                !category.includes('margin') && !category.includes('background') && !category.includes('border')) {
                categories.push(category);
                values.push(value);
            }
        });
    }

    // Require at least 2 data points and reasonable values
    if (categories.length < 2 || values.length < 2) {
        return null;
    }

    // Check if values are reasonable (not CSS values)
    const hasReasonableValues = values.every(v => v > 0 && v < 10000);
    if (!hasReasonableValues) {
        return null;
    }

    // Determine yAxis title based on chart title
    let yAxisTitle = 'Value';
    const titleLower = chartTitle.toLowerCase();
    if (titleLower.includes('price') || titleLower.includes('cost')) {
        yAxisTitle = 'Price';
    } else if (titleLower.includes('amount') || titleLower.includes('value')) {
        yAxisTitle = 'Amount';
    } else if (titleLower.includes('count') || titleLower.includes('number')) {
        yAxisTitle = 'Count';
    }

    return {
        type: 'column',
        title: {
            text: chartTitle,
            align: 'left'
        },
        xAxis: {
            categories: categories
        },
        yAxis: {
            title: {
                text: yAxisTitle
            }
        },
        series: [{
            name: 'Data',
            data: values
        }]
    };
}

/**
 * Updates a node with chart data from a chat response
 * @param nodeData - The current node data
 * @param response - The chat response containing chart data
 * @returns Updated node data with chart information
 */
export function updateNodeWithChartData(nodeData: any, response: ChatResponse): any {
    const chartData = extractChartDataFromResponse(response);

    if (chartData) {
        return {
            ...nodeData,
            chartData: chartData,
            fields: {
                ...nodeData.fields,
                chartType: chartData.type,
                chartTitle: chartData.title?.text || '',
                hasChartData: 'true'
            }
        };
    }

    // If no structured chart data, try to parse from text
    const textChartData = parseChartDataFromText(response.responses[0]?.content || '');

    if (textChartData) {
        return {
            ...nodeData,
            chartData: textChartData,
            fields: {
                ...nodeData.fields,
                chartType: textChartData.type,
                chartTitle: textChartData.title?.text || '',
                hasChartData: 'true'
            }
        };
    }

    return nodeData;
}
