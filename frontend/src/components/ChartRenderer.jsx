import React from 'react';
import {
  ResponsiveContainer,
  LineChart, Line,
  BarChart, Bar,
  AreaChart, Area,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import './ChartRenderer.css';

const DEFAULT_COLORS = [
  '#0078d4', '#e81123', '#ff8c00', '#107c10', '#5c2d91',
  '#008272', '#d83b01', '#0063b1', '#e3008c', '#498205',
];

function formatValue(value) {
  if (typeof value !== 'number') return value;
  if (Math.abs(value) >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
  if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(1)}K`;
  return `$${value.toFixed(2)}`;
}

function formatXLabel(value) {
  if (typeof value !== 'string') return value;
  // Shorten ISO dates
  const dateMatch = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateMatch) return dateMatch[1];
  // Truncate long labels
  return value.length > 25 ? value.slice(0, 23) + '…' : value;
}

// Detect if any X-axis label is long enough to need rotation
function needsRotation(data, xKey) {
  if (!data || !xKey) return false;
  return data.some((d) => typeof d[xKey] === 'string' && d[xKey].length > 12);
}

// XAxis props for rotated labels (used when labels are long)
function xAxisProps(data, xKey) {
  const rotate = needsRotation(data, xKey);
  return rotate
    ? { angle: -35, textAnchor: 'end', height: 80, interval: 0, fontSize: 11 }
    : { fontSize: 12 };
}

/**
 * Renders a chart from JSON specification emitted by the AI.
 *
 * Expected JSON shape:
 * {
 *   "type": "line" | "bar" | "pie" | "area",
 *   "title": "Chart Title",
 *   "xKey": "ColumnForXAxis",
 *   "series": [
 *     { "key": "ColumnName", "label": "Display Label" }
 *   ],
 *   "data": [ { "xKey": ..., "series1": ..., ... }, ... ]
 * }
 */
function ChartRenderer({ spec }) {
  if (!spec || !spec.data || spec.data.length === 0) {
    return <div className="chart-error">No chart data available.</div>;
  }

  const { type = 'line', title, xKey, series = [], data, stacked = false } = spec;
  const isStacked = stacked || type === 'stacked-bar';

  // Auto-detect series from data keys if not explicitly provided
  const seriesList = series.length > 0
    ? series
    : Object.keys(data[0])
        .filter((k) => k !== xKey && typeof data[0][k] === 'number')
        .map((k) => ({ key: k, label: k }));

  const renderChart = () => {
    const xProps = xAxisProps(data, xKey);

    switch (type) {
      case 'bar':
      case 'stacked-bar':
        return (
          <BarChart data={data} margin={{ bottom: xProps.height ? 10 : 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey={xKey} tickFormatter={formatXLabel}
              tick={{ fontSize: xProps.fontSize }}
              angle={xProps.angle} textAnchor={xProps.textAnchor}
              height={xProps.height} interval={xProps.interval ?? 'preserveStartEnd'} />
            <YAxis tickFormatter={formatValue} tick={{ fontSize: 12 }} />
            <Tooltip formatter={formatValue} />
            <Legend wrapperStyle={{ paddingTop: 16 }} />
            {seriesList.map((s, i) => (
              <Bar key={s.key} dataKey={s.key} name={s.label || s.key}
                fill={s.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length]}
                {...(isStacked ? { stackId: 'stack' } : {})}
                isAnimationActive={false} />
            ))}
          </BarChart>
        );

      case 'area':
        return (
          <AreaChart data={data} margin={{ bottom: xProps.height ? 10 : 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey={xKey} tickFormatter={formatXLabel}
              tick={{ fontSize: xProps.fontSize }}
              angle={xProps.angle} textAnchor={xProps.textAnchor}
              height={xProps.height} interval={xProps.interval ?? 'preserveStartEnd'} />
            <YAxis tickFormatter={formatValue} tick={{ fontSize: 12 }} />
            <Tooltip formatter={formatValue} />
            <Legend wrapperStyle={{ paddingTop: 16 }} />
            {seriesList.map((s, i) => (
              <Area key={s.key} type="monotone" dataKey={s.key} name={s.label || s.key}
                stroke={s.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length]}
                fill={s.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length]}
                fillOpacity={0.15}
                isAnimationActive={false} />
            ))}
          </AreaChart>
        );

      case 'pie': {
        const pieKey = seriesList[0]?.key;
        return (
          <PieChart>
            <Tooltip formatter={formatValue} />
            <Legend wrapperStyle={{ paddingTop: 16 }} />
            <Pie data={data} dataKey={pieKey} nameKey={xKey}
              cx="50%" cy="50%" outerRadius="75%" label
              isAnimationActive={false}>
              {data.map((_, i) => (
                <Cell key={i} fill={DEFAULT_COLORS[i % DEFAULT_COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        );
      }

      case 'line':
      default:
        return (
          <LineChart data={data} margin={{ bottom: xProps.height ? 10 : 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
            <XAxis dataKey={xKey} tickFormatter={formatXLabel}
              tick={{ fontSize: xProps.fontSize }}
              angle={xProps.angle} textAnchor={xProps.textAnchor}
              height={xProps.height} interval={xProps.interval ?? 'preserveStartEnd'} />
            <YAxis tickFormatter={formatValue} tick={{ fontSize: 12 }} />
            <Tooltip formatter={formatValue} />
            <Legend wrapperStyle={{ paddingTop: 16 }} />
            {seriesList.map((s, i) => (
              <Line key={s.key} type="monotone" dataKey={s.key} name={s.label || s.key}
                stroke={s.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length]}
                strokeWidth={2} dot={{ r: 3 }}
                strokeDasharray={s.dashed ? '5 5' : undefined}
                isAnimationActive={false} />
            ))}
          </LineChart>
        );
    }
  };

  return (
    <div className="chart-container">
      {title && <div className="chart-title">{title}</div>}
      <ResponsiveContainer width="100%" height={380}>
        {renderChart()}
      </ResponsiveContainer>
    </div>
  );
}

export default ChartRenderer;
