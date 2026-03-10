const { AzureOpenAI } = require('openai');
const fs = require('fs');
const path = require('path');

const client = new AzureOpenAI({
  endpoint: process.env.AZURE_OPENAI_ENDPOINT,
  apiKey: process.env.AZURE_OPENAI_API_KEY,
  apiVersion: '2025-03-01-preview',
  deployment: process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-5-mini',
});

const SYSTEM_PROMPT = fs.readFileSync(
  path.join(__dirname, '..', 'prompts', 'system-prompt-v2.txt'),
  'utf8'
).trim();

/**
 * Shared stream processor for both initial and tool-result turns.
 *
 * Tool calls are extracted from `response.completed` — the only event that
 * reliably contains both `call_id` AND `name` for every function call.
 * `response.function_call_arguments.done` does NOT carry `name` in Azure OpenAI.
 */
async function processStream(stream, onEvent) {
  for await (const event of stream) {
    const type = event.type;

    if (type === 'response.output_text.delta') {
      onEvent({ type: 'text_delta', text: event.delta });

    } else if (type === 'response.output_item.added') {
      // Early signal: show tool status as soon as we know which tool will be called
      const item = event.item;
      if (item?.type === 'function_call' && item.name) {
        onEvent({ type: 'tool_call_started', name: item.name });
      }

    } else if (type === 'response.completed') {
      // Reliably extract all tool calls — this is the only event with both call_id + name
      const output = event.response?.output ?? [];
      for (const item of output) {
        if (item.type === 'function_call') {
          onEvent({
            type: 'tool_call',
            name: item.name,
            args: JSON.parse(item.arguments || '{}'),
            callId: item.call_id,
          });
        }
      }
      onEvent({ type: 'done', responseId: event.response?.id });
    }
  }
}

/**
 * Stream a chat response using the Azure OpenAI Responses API with tool support.
 *
 * @param {Array} messages - Conversation history [{ role, content }]
 * @param {Array} tools - OpenAI tool definitions from MCP server
 * @param {Function} onEvent - Event callback
 */
async function streamChatWithTools(messages, tools, onEvent) {
  try {
    const inputMessages = messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const stream = await client.responses.create({
      model: process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-5-mini',
      input: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...inputMessages,
      ],
      tools,
      stream: true,
    });

    await processStream(stream, onEvent);
  } catch (err) {
    onEvent({ type: 'error', message: err.message });
  }
}

/**
 * Submit tool call results back to the Responses API and continue streaming.
 *
 * @param {string} previousResponseId - ID of the previous response
 * @param {Array} toolResults - Array of { callId, output } objects
 * @param {Array} tools - OpenAI tool definitions
 * @param {Function} onEvent - Event callback
 */
async function submitToolResultsAndStream(previousResponseId, toolResults, tools, onEvent) {
  try {
    const toolOutputItems = toolResults.map((r) => ({
      type: 'function_call_output',
      call_id: r.callId,
      output: typeof r.output === 'string' ? r.output : JSON.stringify(r.output),
    }));

    const stream = await client.responses.create({
      model: process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-5-mini',
      previous_response_id: previousResponseId,
      input: toolOutputItems,
      tools,
      stream: true,
    });

    await processStream(stream, onEvent);
  } catch (err) {
    onEvent({ type: 'error', message: err.message });
  }
}

module.exports = { streamChatWithTools, submitToolResultsAndStream };

