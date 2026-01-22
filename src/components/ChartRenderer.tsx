import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  RadialBarChart,
  RadialBar,
  ComposedChart,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTheme } from "@/contexts/ThemeContext";

export interface ChartData {
  type: "column" | "line" | "pie" | "area" | "donut" | "radial" | "composed";
  title?: {
    text: string;
    align?: "left" | "center" | "right";
  };
  xAxis?: {
    categories: string[];
    title?: string;
  };
  yAxis?: {
    title?: {
      text: string;
    };
  };
  series: Array<{
    name: string;
    data: number[];
    color?: string;
  }>;
  details?: Record<string, string | number>[];
  plotOptions?: {
    column?: {
      stacking?: "normal" | "percent";
    };
  };
}

interface ChartRendererProps {
  chartData: ChartData;
  className?: string;
  compact?: boolean; // New prop for compact mode in chat
}

// Beautiful gradient colors for charts
const GRADIENT_COLORS = [
  "url(#gradient1)", // Blue gradient
  "url(#gradient2)", // Purple gradient
  "url(#gradient3)", // Green gradient
  "url(#gradient4)", // Orange gradient
  "url(#gradient5)", // Pink gradient
  "url(#gradient6)", // Cyan gradient
  "url(#gradient7)", // Red gradient
  "url(#gradient8)", // Yellow gradient
];

const SOLID_COLORS = [
  "#3b82f6", // blue-500
  "#8b5cf6", // purple-500
  "#10b981", // green-500
  "#f59e0b", // yellow-500
  "#ef4444", // red-500
  "#06b6d4", // cyan-500
  "#ec4899", // pink-500
  "#84cc16", // lime-500
];

// Custom tooltip component with better styling
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const details = payload[0].payload.details;
    return (
      <div className="bg-slate-800 border border-slate-600 rounded-lg shadow-xl p-2 backdrop-blur-sm w-fit max-w-[260px] z-50">
        <p className="text-white text-xs font-medium mb-1 pb-1 border-b border-slate-600 break-words">
          {label}
        </p>
        {details ? (
          <div className="max-h-[300px] overflow-y-auto scrollbar-modern pr-1">
            {Object.entries(details).map(([key, value]) => (
              <div
                key={key}
                className="flex flex-row justify-between items-start text-[10px] gap-3 py-0.5 border-b border-slate-700/30 last:border-0"
              >
                <span className="text-slate-400 font-normal min-w-[60px] max-w-[100px] leading-tight">
                  {key}:
                </span>
                <span className="text-slate-200 font-medium text-right break-words flex-1 leading-tight">
                  {value}
                </span>
              </div>
            ))}
          </div>
        ) : (
          payload.map((entry: any, index: number) => (
            <p key={index} className="text-slate-300 text-[10px]">
              <span
                className="inline-block w-2 h-2 rounded-full mr-2"
                style={{ backgroundColor: entry.color }}
              ></span>
              {entry.dataKey}:{" "}
              <span className="text-white font-medium">{entry.value}</span>
            </p>
          ))
        )}
      </div>
    );
  }
  return null;
};

const ChartRenderer: React.FC<ChartRendererProps> = ({
  chartData,
  className = "",
  compact = false,
}) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  // Transform the data for Recharts
  const transformedData = React.useMemo(() => {
    if (!chartData.xAxis?.categories || !chartData.series[0]?.data) {
      return [];
    }

    return chartData.xAxis.categories.map((category, index) => ({
      name: category,
      details: chartData.details ? chartData.details[index] : undefined,
      ...chartData.series.reduce((acc, series) => {
        const signed = series.data[index] ?? 0;
        acc[series.name] = signed; // keep original signed value
        acc[`${series.name}_abs`] = Math.abs(signed); // absolute value for rendering
        return acc;
      }, {} as Record<string, number>),
    }));
  }, [chartData]);

  const renderChart = () => {
    const commonProps = {
      data: transformedData,
      margin: compact
        ? { top: 10, right: 5, left: 5, bottom: 5 }
        : { top: 20, right: 10, left: 10, bottom: 5 },
    };

    const hasNegative = React.useMemo(() => {
      return chartData.series.some((s) => (s.data || []).some((v) => v < 0));
    }, [chartData]);

    switch (chartData.type) {
      case "column":
        return (
          <BarChart {...commonProps}>
            <defs>
              <linearGradient id="gradient1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#1d4ed8" />
              </linearGradient>
              <linearGradient id="gradient2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
              <linearGradient id="gradient3" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="gradient4" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="gradient5" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#db2777" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="name"
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) =>
                hasNegative ? (value === 0 ? "0" : `-${value}`) : `${value}`
              }
            />
            <Tooltip
              cursor={{ fill: "transparent" }}
              content={<CustomTooltip />}
            />
            <Legend />
            {chartData.series.map((series, seriesIndex) => {
              const positiveColor = "#10b981"; // green
              const negativeColor = "#ef4444"; // red
              const absKey = `${series.name}_abs`;

              return (
                <Bar
                  key={series.name}
                  dataKey={absKey} // <-- render using absolute value so bars always point same way
                  radius={[6, 6, 0, 0]}
                  strokeWidth={0}
                  maxBarSize={60}
                  style={{
                    transition: "all 0.3s ease",
                    filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.1))",
                  }}
                >
                  {transformedData.map((entry, idx) => {
                    const signedVal = entry[series.name] ?? 0; // original sign
                    const fillColor =
                      signedVal < 0 ? negativeColor : positiveColor;
                    return (
                      <Cell
                        key={`cell-${seriesIndex}-${idx}`}
                        fill={fillColor}
                      />
                    );
                  })}
                </Bar>
              );
            })}
          </BarChart>
        );

      case "line":
        return (
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="name"
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {chartData.series.map((series, index) => (
              <Line
                key={series.name}
                type="monotone"
                dataKey={series.name}
                stroke={SOLID_COLORS[index % SOLID_COLORS.length]}
                strokeWidth={3}
                dot={{
                  fill: SOLID_COLORS[index % SOLID_COLORS.length],
                  strokeWidth: 2,
                  r: 5,
                }}
                activeDot={{
                  r: 8,
                  stroke: SOLID_COLORS[index % SOLID_COLORS.length],
                  strokeWidth: 2,
                }}
              />
            ))}
          </LineChart>
        );

      case "area":
        return (
          <AreaChart {...commonProps}>
            <defs>
              <linearGradient id="areaGradient1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.1} />
              </linearGradient>
              <linearGradient id="areaGradient2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="name"
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {chartData.series.map((series, index) => (
              <Area
                key={series.name}
                type="monotone"
                dataKey={series.name}
                stackId="1"
                stroke={SOLID_COLORS[index % SOLID_COLORS.length]}
                fill={`url(#areaGradient${(index % 2) + 1})`}
                strokeWidth={2}
              />
            ))}
          </AreaChart>
        );

      case "pie":
        const pieData =
          chartData.xAxis?.categories.map((category, index) => ({
            name: category,
            value: chartData.series[0]?.data[index] || 0,
          })) || [];

        return (
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) =>
                `${name} ${(percent * 100).toFixed(0)}%`
              }
              outerRadius={100}
              fill="#8884d8"
              dataKey="value"
            >
              {pieData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={SOLID_COLORS[index % SOLID_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend />
          </PieChart>
        );

      case "donut":
        const donutData =
          chartData.xAxis?.categories.map((category, index) => ({
            name: category,
            value: chartData.series[0]?.data[index] || 0,
          })) || [];

        return (
          <PieChart>
            <Pie
              data={donutData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) =>
                `${name} ${(percent * 100).toFixed(0)}%`
              }
              outerRadius={100}
              innerRadius={40}
              fill="#8884d8"
              dataKey="value"
            >
              {donutData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={SOLID_COLORS[index % SOLID_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend />
          </PieChart>
        );

      case "radial":
        const radialData =
          chartData.xAxis?.categories.map((category, index) => ({
            name: category,
            value: chartData.series[0]?.data[index] || 0,
            fill: SOLID_COLORS[index % SOLID_COLORS.length],
          })) || [];

        return (
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="20%"
            outerRadius="80%"
            data={radialData}
          >
            <RadialBar dataKey="value" cornerRadius={10} fill="#8884d8" />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
          </RadialBarChart>
        );

      case "composed":
        return (
          <ComposedChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis
              dataKey="name"
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#9ca3af"
              fontSize={12}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            {chartData.series.map((series, index) => (
              <Bar
                key={`bar-${series.name}`}
                dataKey={series.name}
                fill={GRADIENT_COLORS[index % GRADIENT_COLORS.length]}
                radius={[4, 4, 0, 0]}
              />
            ))}
            {chartData.series.map((series, index) => (
              <Line
                key={`line-${series.name}`}
                type="monotone"
                dataKey={series.name}
                stroke={SOLID_COLORS[index % SOLID_COLORS.length]}
                strokeWidth={2}
                dot={false}
              />
            ))}
          </ComposedChart>
        );

      default:
        return (
          <div className="flex items-center justify-center h-64 text-slate-400">
            <p>Unsupported chart type: {chartData.type}</p>
          </div>
        );
    }
  };

  const cardBase =
    (isLight ? "bg-white border-slate-200" : "bg-slate-800 border-slate-700") +
    ` ${className}`;

  if (!transformedData.length) {
    return (
      <Card className={cardBase}>
        <CardContent className="flex items-center justify-center h-64">
          <p className={isLight ? "text-slate-500" : "text-slate-400"}>
            No chart data available
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`${cardBase} ${compact ? "p-2" : ""}`}>
      {chartData.title && (
        <CardHeader className={compact ? "pb-1 pt-2" : "pb-2"}>
          <CardTitle
            className={`${isLight ? "text-slate-900" : "text-white"} ${
              compact ? "text-sm" : "text-lg"
            } font-semibold ${
              chartData.title.align === "center"
                ? "text-center"
                : chartData.title.align === "right"
                ? "text-right"
                : "text-left"
            }`}
          >
            {chartData.title.text}
          </CardTitle>
        </CardHeader>
      )}
      <CardContent className={compact ? "pt-0 px-2 pb-2" : "pt-0"}>
        <ResponsiveContainer width="100%" height={compact ? 200 : 400}>
          {renderChart()}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

export default ChartRenderer;
