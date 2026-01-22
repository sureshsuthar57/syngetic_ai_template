import React from 'react';
import MessageContent from './MessageContent';
import { ApiMessage } from '@/services/chatService';

const HtmlRenderingTest: React.FC = () => {
    // Test message with HTML table
    const testMessage: ApiMessage = {
        id: 'test-html-1',
        content: `Here's a sample table with data:

\`\`\`html
<table border="1">
<tr>
<th>Name</th>
<th>Age</th>
<th>City</th>
</tr>
<tr>
<td>Alice</td>
<td>30</td>
<td>New York</td>
</tr>
<tr>
<td>Bob</td>
<td>25</td>
<td>Los Angeles</td>
</tr>
<tr>
<td>Charlie</td>
<td>35</td>
<td>Chicago</td>
</tr>
</table>
\`\`\`

This should render as a proper table with good contrast instead of showing the HTML code.`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    // Test message with inline HTML (without code blocks)
    const testMessageInline: ApiMessage = {
        id: 'test-html-2',
        content: `Here's another table without code block markers:

<table border="1">
<tr><th>Product</th><th>Price</th><th>Stock</th></tr>
<tr><td>Laptop</td><td>$999</td><td>15</td></tr>
<tr><td>Mouse</td><td>$25</td><td>50</td></tr>
<tr><td>Keyboard</td><td>$75</td><td>30</td></tr>
</table>

This should also render as a table.`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    // Test message with HTML page (should NOT generate chart)
    const testMessageHtmlPage: ApiMessage = {
        id: 'test-html-3',
        content: `Here's a complete HTML page:

\`\`\`html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Test Page</title>
    <style>
        body { font-family: Arial; margin: 0; padding: 20px; }
        .header { background: #333; color: white; padding: 20px; }
        .content { padding: 20px; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Welcome to Our Site</h1>
    </div>
    <div class="content">
        <p>This is a test page with CSS styling.</p>
        <p>font-size: 16px; padding: 10px; margin: 5px;</p>
    </div>
</body>
</html>
\`\`\`

This should render as HTML and NOT generate a chart.`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    // Test message with explicit chart metadata (SHOULD generate chart)
    const testMessageWithChart: ApiMessage = {
        id: 'test-chart-1',
        content: `Here's a sales report with chart data.`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message',
        metadata: [
            {
                type: 'chart',
                data: {
                    chart: {
                        type: 'column'
                    },
                    plotOptions: {
                        column: {
                            stacking: 'normal'
                        }
                    },
                    series: [
                        {
                            data: [100, 150, 200, 180, 220, 250],
                            name: 'Sales'
                        }
                    ],
                    title: {
                        align: 'left',
                        text: 'Monthly Sales Report'
                    },
                    xAxis: {
                        categories: ['January', 'February', 'March', 'April', 'May', 'June'],
                        crosshair: 'crosshair'
                    },
                    yAxis: {
                        title: {
                            text: 'Sales (in USD)'
                        }
                    }
                }
            }
        ]
    };

    // Test message with Chart.js example (should render as HTML)
    const testMessageChartJs: ApiMessage = {
        id: 'test-chartjs-1',
        content: `Here is a simple bar chart representation based on a "Monthly Sales Report" chart structure. If you want to visualize this as HTML in your browser, you can use a library like Highcharts or Chart.js. Here is an example implementation for both:

---

### 1. Chart.js Example (HTML + JavaScript)

\`\`\`html
<!DOCTYPE html>
<html>
<head>
  <title>Monthly Sales Report</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
</head>
<body>
  <h2>Monthly Sales Report</h2>
  <canvas id="salesChart" width="600" height="400"></canvas>
  <script>
    const ctx = document.getElementById('salesChart').getContext('2d');
    const salesChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['January', 'February', 'March', 'April', 'May', 'June'],
        datasets: [{
          label: 'Sales (in USD)',
          data: [0, 0, 0, 0, 0, 0], // Example data
          backgroundColor: 'rgba(54, 162, 235, 0.6)'
        }]
      },
      options: {
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
  </script>
</body>
</html>
\`\`\`

---

### 2. Highcharts Example (HTML + JavaScript)

\`\`\`html
<!DOCTYPE html>
<html>
<head>
  <title>Monthly Sales Report</title>
  <script src="https://code.highcharts.com/highcharts.js"></script>
</head>
<body>
  <div id="container" style="width: 600px; height: 400px;"></div>
  <script>
    Highcharts.chart('container', {
      chart: { type: 'column' },
      title: { text: 'Monthly Sales Report', align: 'left' },
      xAxis: {
        categories: ['January', 'February', 'March', 'April', 'May', 'June'],
        crosshair: true
      },
      yAxis: {
        min: 0,
        title: { text: 'Sales (in USD)' }
      },
      plotOptions: {
        column: { stacking: 'normal' }
      },
      series: [{
        name: 'Sales',
        data: [0, 0, 0, 0, 0, 0]
      }]
    });
  </script>
</body>
</html>
\`\`\`

---

**Let me know if you want the chart with your own data, more series, interactive features, or in a different style!**`,
        role: 'assistant',
        created_at: Date.now() / 1000,
        type: 'message'
    };

    return (
        <div className="p-6 space-y-6 bg-slate-900 min-h-screen">
            <h1 className="text-2xl font-bold text-white mb-6">HTML Rendering Test</h1>

            {/* Test message with HTML code block */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message with HTML Code Block</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={testMessage} />
                </div>
            </div>

            {/* Test message with inline HTML */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message with Inline HTML</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={testMessageInline} />
                </div>
            </div>

            {/* Test message with HTML page (should NOT generate chart) */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message with HTML Page (No Chart)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={testMessageHtmlPage} />
                </div>
            </div>

            {/* Test message with explicit chart metadata (SHOULD generate chart) */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Message with Chart Metadata (Should Show Chart)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={testMessageWithChart} />
                </div>
            </div>

            {/* Test message with Chart.js example (should render as HTML) */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Chart.js Example (Should Render as HTML)</h2>
                <div className="bg-slate-700 rounded-lg p-4">
                    <MessageContent message={testMessageChartJs} />
                </div>
            </div>

            {/* Raw content display */}
            <div className="bg-slate-800 rounded-lg p-4">
                <h2 className="text-lg font-semibold text-white mb-3">Raw Message Content</h2>
                <pre className="text-sm text-slate-300 bg-slate-700 p-4 rounded-lg overflow-auto">
                    {testMessage.content}
                </pre>
            </div>
        </div>
    );
};

export default HtmlRenderingTest;
