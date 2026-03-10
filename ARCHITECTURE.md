# AI Chat Streaming Architecture

This document explains exactly how the AI Chat page works end-to-end — from the moment you press Enter to the final chart rendering. Read this like you're watching Network tab + Console in browser DevTools.

---

## Overview: The 6 Actors

```
┌──────────┐   ┌──────────┐   ┌───────────────┐   ┌──────────┐   ┌──────────────┐   ┌──────┐
│  Browser  │──▶│  Express  │──▶│  Azure OpenAI  │──▶│  Express  │──▶│  MCP Server   │──▶│  ADX  │
│ (React)   │◀──│  Backend  │◀──│  (GPT-5-mini)  │◀──│  Backend  │◀──│  (Python)     │◀──│      │
└──────────┘   └──────────┘   └───────────────┘   └──────────┘   └──────────────┘   └──────┘
     SSE           OBO              Streaming            Tool            KQL Query
   stream        exchange           Responses           Calls           with user
                                      API                               token
```

---

## Phase 1: User Sends a Message

### What happens in the browser

**File: `ChatPage.jsx` → `handleSend()`**

```
1. User types "Show daily costs for last month" and presses Enter
2. ChatPage creates: { role: "user", content: "Show daily costs..." }
3. Appends it to messages state array
4. Creates an EMPTY assistant placeholder: { role: "assistant", content: "" }
5. Sets isStreaming = true (disables input, shows cursor ▍)
6. Calls sendMessage(...)
```

### What happens on the network

**File: `chatService.js` → `sendMessage()`**

```
Step 1: Get MSAL access token
        acquireAccessToken(msalInstance, account)
        → Returns JWT scoped to "api://backend-client-id/access_as_user"

Step 2: POST /api/chat
```

**DevTools Network tab — you'd see:**

```
POST http://localhost:5000/api/chat
Headers:
  Content-Type: application/json
  Authorization: Bearer eyJ0eXAi...  (MSAL token for backend API)
Body:
  {
    "messages": [
      { "role": "user", "content": "Show daily costs for last month" }
    ]
  }

Response Headers:
  Content-Type: text/event-stream    ← THIS is the key — not JSON!
  Cache-Control: no-cache
  Connection: keep-alive
  X-Accel-Buffering: no
```

> **Why `text/event-stream` and not `application/json`?**
> Because the response will take 10-30 seconds. Instead of waiting for the full response, we stream chunks as they arrive. Each chunk appears in the Network tab's "EventStream" preview.

### Why we use `fetch()` instead of `EventSource`

```js
// ❌ EventSource can NOT:
//    - Send POST requests (GET only)
//    - Set Authorization headers
//    - Send a JSON body
const es = new EventSource('/api/chat'); // No auth, no body!

// ✅ fetch() + ReadableStream can do all of this:
const response = await fetch('/api/chat', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ messages }),
});
const reader = response.body.getReader(); // Stream the SSE response
```

---

## Phase 2: Backend Prepares (chatController.js)

```
Request arrives at POST /api/chat
         │
         ▼
┌─ validateToken middleware ─────────────────────┐
│  Verifies the MSAL Bearer token                │
│  Decodes: { aud, oid, email, scp }             │
│  Attaches raw token string to req.token        │
└────────────────────────────────────────────────┘
         │
         ▼
┌─ chatController.chat() ───────────────────────┐
│                                                │
│  1. Set SSE response headers                   │
│     res.setHeader('Content-Type',              │
│       'text/event-stream')                     │
│     res.flushHeaders()  ← sends headers NOW    │
│                                                │
│  2. Exchange MSAL token for ADX token (OBO)    │
│     getADXToken(req.token)                     │
│     → MSAL ConfidentialClientApplication       │
│       .acquireTokenOnBehalfOf()                │
│     → Returns ADX-scoped JWT                   │
│                                                │
│  3. Fetch MCP tools list                       │
│     getTools(adxToken)                         │
│     → HTTP POST to MCP server /mcp             │
│       with Authorization: Bearer <adxToken>    │
│     → Returns 5 tools: list_tables,            │
│       get_table_schema, sample_table_data,     │
│       get_table_details, execute_query         │
│     → Converts to OpenAI tool format           │
│                                                │
│  4. Start the agentic loop...                  │
└────────────────────────────────────────────────┘
```

---

## Phase 3: Azure OpenAI Streaming (The Agentic Loop)

This is the core. The backend acts as an **agent** — it streams from OpenAI, detects tool calls, executes them via MCP, feeds results back, and loops.

### First Turn — `streamChatWithTools()`

**File: `azureOpenAIService.js`**

```
POST https://<endpoint>/openai/deployments/gpt-5-mini/responses
Headers:
  api-key: <AZURE_OPENAI_API_KEY>
  api-version: 2025-03-01-preview
Body:
  {
    "model": "gpt-5-mini",
    "stream": true,              ← streaming!
    "input": [
      { "role": "system", "content": "<system prompt>" },
      { "role": "user", "content": "Show daily costs for last month" }
    ],
    "tools": [
      { "type": "function", "name": "execute_query", "parameters": {...} },
      { "type": "function", "name": "list_tables", "parameters": {...} },
      ...
    ]
  }
```

### What Azure OpenAI streams back (event by event)

The response is an async iterator of events. Here's what `processStream()` handles:

```
Event 1: { type: "response.output_item.added", item: { type: "function_call", name: "get_table_schema", call_id: "call_abc123" } }
         → onEvent({ type: 'tool_call_started', name: 'get_table_schema' })
         → Backend sends SSE: data: {"type":"tool_status","message":"Calling tool: get_table_schema..."}
         → Browser shows: 🔄 Calling tool: get_table_schema...

Event 2: { type: "response.function_call_arguments.delta", delta: '{"table' }
         → (ignored — we wait for the complete event)

Event 3: { type: "response.function_call_arguments.delta", delta: '": "Costs"}' }
         → (ignored)

Event 4: { type: "response.completed", response: { id: "resp_xyz", output: [
            { type: "function_call", name: "get_table_schema", call_id: "call_abc123", arguments: '{"table": "Costs"}' }
          ]}}
         → onEvent({ type: 'tool_call', name: 'get_table_schema', args: { table: 'Costs' }, callId: 'call_abc123' })
         → onEvent({ type: 'done', responseId: 'resp_xyz' })
```

> **Why extract tool calls from `response.completed` and not `response.function_call_arguments.done`?**
> Azure OpenAI's `response.function_call_arguments.done` event does NOT include `name` or `call_id` reliably. Only `response.completed` has the full, accurate function call objects.

### Agentic Loop — Back in `chatController.js`

```
After streamChatWithTools() finishes:
  pendingToolCalls = [{ name: 'get_table_schema', args: { table: 'Costs' }, callId: 'call_abc123' }]
  currentResponseId = 'resp_xyz'

LOOP ITERATION 1:
  │
  ├── callTool('get_table_schema', { table: 'Costs' }, adxToken)
  │     │
  │     ├── Creates new MCP client (HTTP transport)
  │     │     POST http://adx-mcp-server:8080/mcp
  │     │     Headers: Authorization: Bearer <ADX OBO token>  ← user's security context!
  │     │
  │     ├── MCP server reads the Authorization header
  │     │   get_http_headers() → { authorization: 'Bearer eyJ...' }
  │     │   Extracts token → KustoConnectionStringBuilder.with_aad_user_token_authentication()
  │     │   Executes KQL: .show table Costs schema
  │     │
  │     └── Returns: "Column: BilledCost, Type: real\nColumn: ChargePeriodStart, Type: datetime\n..."
  │
  ├── submitToolResultsAndStream(currentResponseId, toolResults, tools, handleEvent)
  │     │
  │     │   POST to Azure OpenAI Responses API:
  │     │   {
  │     │     "model": "gpt-5-mini",
  │     │     "stream": true,
  │     │     "previous_response_id": "resp_xyz",   ← chains to previous turn
  │     │     "input": [{
  │     │       "type": "function_call_output",
  │     │       "call_id": "call_abc123",
  │     │       "output": "Column: BilledCost, Type: real\n..."
  │     │     }],
  │     │     "tools": [...]
  │     │   }
  │     │
  │     └── OpenAI may:
  │           a) Stream text → SSE to browser (user sees words appearing)
  │           b) Request another tool call → loop again (max 10 iterations)
  │
  └── If pendingToolCalls is empty → exit loop
```

### Multi-tool example (parallel execution)

If OpenAI requests 2 tools at once:

```
response.completed → output: [
  { type: "function_call", name: "get_table_schema", call_id: "call_1", arguments: '{"table":"Costs"}' },
  { type: "function_call", name: "execute_query",    call_id: "call_2", arguments: '{"query":"Costs | take 10"}' }
]

→ pendingToolCalls = [
    { name: 'get_table_schema', callId: 'call_1', args: { table: 'Costs' } },
    { name: 'execute_query',    callId: 'call_2', args: { query: 'Costs | take 10' } }
  ]

→ Promise.all([
    callTool('get_table_schema', ..., adxToken),   // Runs simultaneously
    callTool('execute_query', ..., adxToken)        // Runs simultaneously
  ])

→ Both results submitted together in one submitToolResultsAndStream() call
```

---

## Phase 4: SSE Stream to Browser

### What the browser sees in the Network tab EventStream

As the backend receives text deltas from OpenAI, it writes them to the HTTP response:

```
data: {"type":"tool_status","message":"Calling tool: get_table_schema..."}

data: {"type":"tool_status","message":"Calling tool: execute_query..."}

data: {"type":"text_delta","text":"Here"}

data: {"type":"text_delta","text":" are"}

data: {"type":"text_delta","text":" the"}

data: {"type":"text_delta","text":" daily costs"}

data: {"type":"text_delta","text":":\n\n```kql\nCosts\n| where ..."}

data: {"type":"text_delta","text":"```\n\n```chart\n{\"type\":\"line\"..."}

data: {"type":"text_delta","text":"}\n```"}

data: [DONE]
```

### How `chatService.js` processes this stream

```js
const reader = response.body.getReader();   // ReadableStream reader
const decoder = new TextDecoder();
let buffer = '';

while (true) {
  const { done, value } = await reader.read();  // Read next chunk of bytes
  if (done) break;

  buffer += decoder.decode(value, { stream: true });  // Bytes → UTF-8 string

  // SSE format: each message is "data: {...}\n\n"
  // A single reader.read() may contain:
  //   - Multiple complete "data:" lines
  //   - A partial line (split across chunks)
  // So we buffer and split by newlines:

  const lines = buffer.split('\n');
  buffer = lines.pop();   // Keep last (possibly incomplete) line

  for (const line of lines) {
    if (!line.startsWith('data: ')) continue;    // Skip empty lines
    const raw = line.slice(6).trim();            // Remove "data: " prefix
    if (raw === '[DONE]') { onDone(); return; }  // Stream finished
    const event = JSON.parse(raw);               // Parse JSON
    onChunk(event);                              // Dispatch to ChatPage
  }
}
```

---

## Phase 5: React State Updates & Re-rendering

### How `ChatPage.jsx` processes each chunk

```js
const onChunk = (event) => {
  if (event.type === "text_delta") {
    // APPEND the text fragment to the assistant message being streamed
    setMessages((prev) => {
      const updated = [...prev];
      updated[assistantIndex] = {
        ...updated[assistantIndex],
        content: updated[assistantIndex].content + event.text,
        //       ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^   ^^^^^^^^^^
        //       accumulated so far                 new fragment
        //       "Here are the daily"             + " costs"
      };
      return updated;
    });

  } else if (event.type === "tool_status") {
    setToolStatus(event.message);
    // Shows: 🔄 Calling tool: execute_query...
  }
};
```

### The growing content string during streaming

```
After chunk 1:  content = "Here"
After chunk 2:  content = "Here are"
After chunk 3:  content = "Here are the"
After chunk 4:  content = "Here are the daily costs"
...
After chunk N:  content = "Here are the daily costs:\n\n```kql\nCosts | where...\n```\n\n```chart\n{...}\n```"
```

Each `setMessages()` call triggers a React re-render → `ChatMessage` re-renders with the updated content.

---

## Phase 6: Markdown & Chart Rendering

### How `ChatMessage.jsx` renders the final content

```
content string
     │
     ▼
<ReactMarkdown remarkPlugins={[remarkGfm]}>
     │
     ├── Regular text → <p>, <h3>, <ul>, <li>, <strong>, etc.
     │
     ├── ```kql ... ``` → code component called with className="language-kql"
     │     │
     │     ▼
     │   <CodeBlock language="kql">
     │     → Maps kql → sql (Prism grammar)
     │     → Shows "KQL" label + Copy button
     │     → <SyntaxHighlighter style={vscDarkPlus}> with SQL highlighting
     │
     └── ```chart ... ``` → code component called with className="language-chart"
           │
           ▼
         <CodeBlock language="chart">
           → Detects "chart" is in CHART_LANGUAGES set
           → JSON.parse(code) → chart spec object
           → <ChartRenderer spec={spec} />
              │
              ▼
           Recharts renders the appropriate chart:
              spec.type === "line"  → <LineChart>
              spec.type === "bar"   → <BarChart>
              spec.type === "pie"   → <PieChart>
              spec.type === "area"  → <AreaChart>
```

### Chart JSON spec (emitted by AI in a ```chart block)

```json
{
  "type": "line",
  "title": "Daily Cost Trend — Last Month",
  "xKey": "Day",
  "series": [
    { "key": "DailyCost", "label": "Daily Cost" },
    { "key": "Avg", "label": "Average", "dashed": true },
    { "key": "Threshold", "label": "Threshold", "dashed": true }
  ],
  "data": [
    { "Day": "2026-02-01", "DailyCost": 150.5, "Avg": 120.3, "Threshold": 200.1 },
    { "Day": "2026-02-02", "DailyCost": 175.2, "Avg": 120.3, "Threshold": 200.1 }
  ]
}
```

### What happens during streaming (partial markdown)

While the AI is still streaming, the content might be mid-code-block:

```
content = "Here are the results:\n\n```kql\nCosts | whe"
```

ReactMarkdown renders this as a paragraph + an unclosed code block. It's not perfect visually during streaming (you may see raw backticks momentarily), but as soon as the closing ` ``` ` arrives, the code block renders correctly with syntax highlighting. The chart renders only when the full JSON is received and valid.

---

## Streaming Cursor (▍)

```jsx
{isStreaming && i === messages.length - 1 && msg.role === "assistant" && (
  <span className="chat-message__cursor">▍</span>
)}
```

- Shows on the LAST message only
- Only while `isStreaming === true`
- Only on assistant messages (not user)
- CSS animation: `blink 1s step-end infinite`
- Disappears when `onDone()` sets `isStreaming = false`

---

## Complete Timeline (What You'd See in DevTools)

```
T+0ms     User clicks Send
T+5ms     POST /api/chat fires (Network tab: pending...)
T+10ms    Response headers arrive (200, text/event-stream)
T+50ms    Backend: validateToken OK
T+200ms   Backend: OBO token exchange complete
T+400ms   Backend: MCP getTools() complete (5 tools)
T+500ms   Backend: Azure OpenAI streaming request sent
T+800ms   SSE: {"type":"tool_status","message":"Calling tool: get_table_schema..."}
T+1.2s    Backend: OpenAI response.completed (wants get_table_schema)
T+1.5s    Backend: MCP callTool('get_table_schema') complete
T+1.7s    Backend: submitToolResultsAndStream() — sends schema back to OpenAI
T+2.0s    SSE: {"type":"tool_status","message":"Calling tool: execute_query..."}
T+2.5s    Backend: OpenAI response.completed (wants execute_query)
T+4.0s    Backend: MCP callTool('execute_query') complete (ADX query ran!)
T+4.2s    Backend: submitToolResultsAndStream() — sends query results to OpenAI
T+4.5s    SSE: {"type":"text_delta","text":"Here"}       ← text starts flowing
T+4.6s    SSE: {"type":"text_delta","text":" are the"}
T+4.8s    SSE: {"type":"text_delta","text":" daily costs..."}
...       (many text_delta events, ~50-200 chunks)
T+8.0s    SSE: {"type":"text_delta","text":"```chart\n{\"type\":\"line\",...}```"}
T+8.5s    SSE: data: [DONE]
T+8.5s    Browser: isStreaming = false, cursor disappears
T+8.6s    ReactMarkdown re-renders → chart JSON parsed → Recharts renders line chart
```

---

## Key Design Decisions

| Decision | Why |
|---|---|
| `fetch` + `ReadableStream` instead of `EventSource` | Need POST, custom headers, JSON body |
| Tool calls from `response.completed` not `.done` | Azure OpenAI doesn't include `name`/`call_id` in `.done` event |
| New MCP client per request (not shared) | Each request has a different ADX OBO token |
| `res.flushHeaders()` before any SSE | Ensures browser connection opens immediately |
| Chart data in AI-generated ` ```chart ` block | AI picks chart type + uses real data; no backend parsing needed |
| `previous_response_id` for multi-turn | Azure OpenAI Responses API handles conversation threading server-side |
| Max 10 loop iterations | Prevents infinite agentic loops if AI keeps requesting tools |
| Parallel tool execution via `Promise.all` | Speed — when AI requests 2+ tools, run them simultaneously |
