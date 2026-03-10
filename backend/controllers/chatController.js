const { getADXToken } = require('../services/oboService');
const { getTools, callTool } = require('../services/mcpClientService');
const { streamChatWithTools, submitToolResultsAndStream } = require('../services/azureOpenAIService');

/**
 * POST /api/chat
 * SSE streaming chat endpoint. Accepts conversation messages, exchanges
 * the user's MSAL token for an ADX OBO token, then orchestrates
 * Azure OpenAI Responses API + MCP tool calls.
 *
 * Request body: { messages: [{ role: 'user'|'assistant', content: string }] }
 * Response: text/event-stream with events:
 *   data: {"type":"text_delta","text":"..."}
 *   data: {"type":"tool_status","message":"..."}
 *   data: {"type":"error","message":"..."}
 *   data: [DONE]
 */
async function chat(req, res) {
  const { messages } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const sendEvent = (data) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  const sendDone = () => {
    res.write('data: [DONE]\n\n');
    res.end();
  };

  try {
    // Exchange user token for ADX-scoped OBO token
    const userToken = req.token;
    const adxToken = await getADXToken(userToken);

    // Fetch MCP tools (dynamically, with ADX token)
    const tools = await getTools(adxToken);

    // Agentic loop: stream → tool calls → submit results → stream again
    let currentResponseId = null;
    let pendingToolCalls = [];
    let loopCount = 0;
    const MAX_LOOPS = 10;

    const handleEvent = (event) => {
      if (event.type === 'text_delta') {
        sendEvent({ type: 'text_delta', text: event.text });
      } else if (event.type === 'tool_call_started') {
        // Early status: tool name is known before args are complete
        sendEvent({ type: 'tool_status', message: `Calling tool: ${event.name}...`, toolName: event.name });
      } else if (event.type === 'tool_call') {
        pendingToolCalls.push({ name: event.name, args: event.args, callId: event.callId });
      } else if (event.type === 'done') {
        currentResponseId = event.responseId;
      } else if (event.type === 'error') {
        sendEvent({ type: 'error', message: event.message });
      }
    };

    // First turn
    await streamChatWithTools(messages, tools, handleEvent);

    // Agentic loop: keep processing tool calls until no more
    while (pendingToolCalls.length > 0 && loopCount < MAX_LOOPS) {
      loopCount++;
      const callsToProcess = [...pendingToolCalls];
      pendingToolCalls = [];

      // Execute all tool calls (in parallel for speed)
      const toolResults = await Promise.all(
        callsToProcess.map(async ({ name, args, callId }) => {
          try {
            const output = await callTool(name, args, adxToken);
            return { callId, output };
          } catch (err) {
            return { callId, output: `Error calling ${name}: ${err.message}` };
          }
        })
      );

      // Submit results and continue streaming
      await submitToolResultsAndStream(currentResponseId, toolResults, tools, handleEvent);
    }

    sendDone();
  } catch (err) {
    console.error('[ChatController] Error:', err.message);
    sendEvent({ type: 'error', message: err.message });
    sendDone();
  }
}

module.exports = { chat };
