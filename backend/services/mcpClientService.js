const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

const MCP_SERVER_URL = process.env.ADX_MCP_SERVER_URL || 'http://127.0.0.1:8080/mcp';

/**
 * Create a connected MCP client that forwards the ADX OBO token
 * as an Authorization header so the MCP server executes KQL queries
 * in the user's security context.
 *
 * @param {string} adxToken - ADX-scoped OBO access token
 * @returns {Promise<Client>} Connected MCP client
 */
async function createMcpClient(adxToken) {
  const transport = new StreamableHTTPClientTransport(new URL(MCP_SERVER_URL), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${adxToken}`,
      },
    },
  });

  const client = new Client({ name: 'adx-webapp-backend', version: '1.0.0' });
  await client.connect(transport);
  return client;
}

/**
 * Fetch all tools from the MCP server and convert them to the
 * OpenAI Responses API tool schema format.
 *
 * @param {string} adxToken - ADX-scoped OBO access token
 * @returns {Promise<Array>} Array of OpenAI-compatible tool definitions
 */
async function getTools(adxToken) {
  const client = await createMcpClient(adxToken);
  try {
    const { tools } = await client.listTools();
    return tools.map((tool) => ({
      type: 'function',
      name: tool.name,
      description: tool.description,
      parameters: tool.inputSchema || { type: 'object', properties: {} },
    }));
  } finally {
    await client.close();
  }
}

/**
 * Call a single MCP tool and return its result as a string.
 *
 * @param {string} toolName - MCP tool name
 * @param {object} toolArgs - Tool arguments
 * @param {string} adxToken - ADX-scoped OBO access token
 * @returns {Promise<string>} Tool result serialized as JSON string
 */
async function callTool(toolName, toolArgs, adxToken) {
  const client = await createMcpClient(adxToken);
  try {
    const result = await client.callTool({ name: toolName, arguments: toolArgs });
    const content = result.content;
    if (!content || content.length === 0) return 'No results returned.';

    const texts = content
      .filter((c) => c.type === 'text')
      .map((c) => c.text);

    return texts.length > 0 ? texts.join('\n') : JSON.stringify(content);
  } finally {
    await client.close();
  }
}

module.exports = { getTools, callTool };
