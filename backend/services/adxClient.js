const { Client, KustoConnectionStringBuilder } = require('azure-kusto-data');
const { getADXToken } = require('./oboService');

/**
 * Execute a KQL query against Azure Data Explorer
 * @param {string} query - The KQL query to execute
 * @param {string} userToken - The user's access token for OBO flow
 * @returns {Promise<Object>} - Query results
 */
async function executeQuery(query, userToken) {
  try {
    // Get ADX token via OBO flow
    const adxToken = await getADXToken(userToken);

    // Build connection string with token
    const kcsb = KustoConnectionStringBuilder.withAccessToken(
      process.env.ADX_CLUSTER_URL,
      adxToken
    );

    // Create Kusto client
    const kustoClient = new Client(kcsb);

    // Execute query
    console.log(`Executing query on database: ${process.env.ADX_DATABASE}`);
    const response = await kustoClient.execute(process.env.ADX_DATABASE, query);

    // Parse results
    const results = parseKustoResults(response);

    console.log(results.rows[0])

    console.log(`Query executed successfully. Rows returned: ${results.rows.length}`);
    return results;
  } catch (error) {
    console.error('Query execution failed:', error.message);
    throw error;
  }
}

/**
 * Parse Kusto query results into a structured format
 * @param {Object} response - Raw Kusto response
 * @returns {Object} - Parsed results with columns and rows
 */
function parseKustoResults(response) {
  try {
    const primaryResults = response.primaryResults[0];

    if (!primaryResults) {
      return { columns: [], rows: [], rowCount: 0 };
    }

    // Extract column information
    const columns = primaryResults.columns.map(col => ({
      name: col.name,
      type: col.type
    }));

    // Extract rows - convert iterator to array
    const rows = Array.from(primaryResults.rows());

    return {
      columns,
      rows,
      rowCount: rows.length
    };
  } catch (error) {
    console.error('Failed to parse Kusto results:', error.message);
    throw new Error('Failed to parse query results');
  }
}

/**
 * Validate KQL query for basic security issues
 * @param {string} query - The KQL query to validate
 * @returns {Object} - Validation result
 */
function validateQuery(query) {
  if (!query || typeof query !== 'string') {
    return { valid: false, error: 'Query must be a non-empty string' };
  }

  const trimmedQuery = query.trim();

  if (trimmedQuery.length === 0) {
    return { valid: false, error: 'Query cannot be empty' };
  }

  if (trimmedQuery.length > 10000) {
    return { valid: false, error: 'Query exceeds maximum length of 10000 characters' };
  }

  // Check for dangerous operations
  const dangerousPatterns = [
    /\.drop\s+/i,
    /\.delete\s+/i,
    /\.set-or-replace\s+/i,
    /\.alter\s+/i,
    /\.create\s+/i
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(trimmedQuery)) {
      return {
        valid: false,
        error: 'Query contains restricted operations (drop, delete, alter, create)'
      };
    }
  }

  return { valid: true };
}

module.exports = {
  executeQuery,
  validateQuery
};
