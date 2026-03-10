import React, { useState } from "react";
import { useMsal } from "@azure/msal-react";
import { executeQuery } from "../services/adxService";
import ResultsDisplay from "./ResultsDisplay";
import ErrorMessage from "./ErrorMessage";
import "./QueryInterface.css";

function QueryInterface() {
  const { instance } = useMsal();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!query.trim()) {
      setError("Please enter a query");
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await executeQuery(query, instance);
      setResults(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setQuery("");
    setResults(null);
    setError(null);
  };

  return (
    <div className="query-interface">
      <h2>Azure Data Explorer Query</h2>

      <form onSubmit={handleSubmit} className="query-form">
        <div className="query-input-container">
          <label htmlFor="query">KQL Query:</label>
          <textarea
            id="query"
            className="query-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter your KQL query here... (e.g., TableName | take 10)"
            rows={8}
            disabled={loading}
          />
        </div>

        <div className="button-group">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading || !query.trim()}
          >
            {loading ? "Executing..." : "Execute Query"}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClear}
            disabled={loading}
          >
            Clear
          </button>
        </div>
      </form>

      {loading && (
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Executing query...</p>
        </div>
      )}

      {error && <ErrorMessage message={error} onClose={() => setError(null)} />}

      {results && <ResultsDisplay results={results} />}
    </div>
  );
}

export default QueryInterface;
