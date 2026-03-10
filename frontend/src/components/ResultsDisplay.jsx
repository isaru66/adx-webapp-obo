import React, { useState } from "react";
import "./ResultsDisplay.css";

function ResultsDisplay({ results }) {
  const [viewMode, setViewMode] = useState("table"); // 'table' or 'json'

  if (!results || !results.columns || !results.rows) {
    return null;
  }

  const { columns, rows, rowCount } = results;

  return (
    <div className="results-display">
      <div className="results-header">
        <h3>Query Results ({rowCount} rows)</h3>
        <div className="view-toggle">
          <button
            className={`toggle-btn ${viewMode === "table" ? "active" : ""}`}
            onClick={() => setViewMode("table")}
          >
            Table
          </button>
          <button
            className={`toggle-btn ${viewMode === "json" ? "active" : ""}`}
            onClick={() => setViewMode("json")}
          >
            JSON
          </button>
        </div>
      </div>

      {viewMode === "table" ? (
        <div className="table-container">
          <table className="results-table">
            <thead>
              <tr>
                {columns.map((col, idx) => (
                  <th key={idx}>
                    {col.name}
                    <span className="column-type">{col.type}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {columns.map((col, colIdx) => (
                    <td key={colIdx}>{formatValue(row[col.name])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <pre className="json-view">{JSON.stringify(results, null, 2)}</pre>
      )}
    </div>
  );
}

function formatValue(value) {
  if (value === null || value === undefined) {
    return <span className="null-value">null</span>;
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}

export default ResultsDisplay;
