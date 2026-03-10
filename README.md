# Azure Data Explorer Query Tool

A React application with Entra ID (Azure AD) authentication that uses On-Behalf-Of (OBO) flow to securely query Azure Data Explorer. Includes an **AI Chat page** powered by Azure OpenAI that lets you query ADX using natural language via an MCP (Model Context Protocol) tool server.

## Architecture

### KQL Query Page

```mermaid
graph LR
    A[React SPA] -->|1. Login| B[Entra ID]
    B -->|2. Access Token| A
    A -->|3. API Call + Token| C[Express Backend]
    C -->|4. OBO Token Exchange| B
    B -->|5. ADX Token| C
    C -->|6. Query| D[Azure Data Explorer]
    D -->|7. Results| C
    C -->|8. Results| A
```

### AI Chat Page

```mermaid
graph LR
    A[React SPA] -->|1. POST /api/chat + Token| C[Express Backend]
    C -->|2. OBO Exchange| B[Entra ID]
    B -->|3. ADX Token| C
    C -->|4. Stream request + ADX Token| E[Azure OpenAI]
    E -->|5. Tool call| C
    C -->|6. Tool call + ADX Token| M[ADX MCP Server]
    M -->|7. Query with user token| D[Azure Data Explorer]
    D -->|8. Results| M
    M -->|9. Tool result| C
    C -->|10. Submit result| E
    E -->|11. AI response stream| C
    C -->|12. SSE stream| A
```

**AI Chat Flow:**

1. User signs in and navigates to the AI Chat page (`/chat`)
2. React sends the message to `POST /api/chat` with a Bearer token
3. Backend exchanges it for an ADX-scoped OBO token
4. Backend calls Azure OpenAI (Responses API, streaming) with MCP tools listed
5. When OpenAI calls a tool, backend forwards it to the Python MCP server — with the ADX token in the `Authorization` header so queries run in the **user's security context**
6. AI response streams back to the browser as Server-Sent Events (SSE)

## Prerequisites

- **Node.js**: v18.x or higher
- **Python**: v3.10+ with `uv` (for the MCP server)
- **Azure Subscription** with permissions to create:
  - 2 App Registrations (Frontend SPA + Backend API)
  - Azure Data Explorer cluster and database
  - Azure OpenAI resource with a `gpt-5-mini` deployment (for AI Chat)
- **VS Code** with GitHub Copilot (recommended for development)

## Quick Start

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

**Backend**: Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Description |
|---|---|
| `TENANT_ID` | Azure AD tenant ID |
| `BACKEND_CLIENT_ID` | Backend app registration client ID |
| `BACKEND_CLIENT_SECRET` | Backend app registration secret |
| `ADX_CLUSTER_URL` | ADX cluster URL (e.g. `https://cluster.region.kusto.windows.net`) |
| `ADX_DATABASE` | ADX database name |
| `AZURE_OPENAI_ENDPOINT` | Azure OpenAI resource endpoint |
| `AZURE_OPENAI_API_KEY` | Azure OpenAI API key |
| `AZURE_OPENAI_DEPLOYMENT` | Deployment name (default: `gpt-5-mini`) |
| `ADX_MCP_SERVER_URL` | MCP server URL (default: `http://127.0.0.1:8080/mcp`) |

**Frontend**: Copy `frontend/.env.example` to `frontend/.env` and fill in:

| Variable | Description |
|---|---|
| `REACT_APP_CLIENT_ID` | Frontend app registration client ID |
| `REACT_APP_TENANT_ID` | Azure AD tenant ID |
| `REACT_APP_BACKEND_CLIENT_ID` | Backend app registration client ID |

**MCP Server**: The `backend-adx-mcp-server/.env` is already configured for HTTP mode. Verify:

| Variable | Description |
|---|---|
| `ADX_CLUSTER_URL` | ADX cluster URL |
| `ADX_DATABASE` | ADX database name |
| `ADX_MCP_SERVER_TRANSPORT` | Set to `http` |
| `ADX_MCP_BIND_PORT` | Set to `8080` |

### 3. Setup Azure Resources

Follow instructions in [SETUP.md](SETUP.md) to configure:

- Frontend SPA app registration
- Backend API app registration with OBO permissions
- ADX database permissions

### 4. Start the MCP Server

The AI Chat page requires the ADX MCP server to be running:

```bash
cd backend-adx-mcp-server
uv run adx-mcp-server
```

The server starts on `http://127.0.0.1:8080/mcp` by default.

### 5. Run the Application

**Development (both frontend + backend):**

```bash
npm run dev
```

**Or run separately:**

```bash
# Backend
cd backend && npm run dev

# Frontend
cd frontend && npm start
```

- Backend: http://localhost:5000
- Frontend: http://localhost:3000

### Docker Compose

To run everything (frontend, backend, MCP server) in containers:

```bash
docker-compose up --build
```

## Project Structure

```
adx-webapp-obo/
├── backend/                        # Express API server
│   ├── controllers/
│   │   ├── adxController.js       # KQL query endpoint
│   │   └── chatController.js      # AI chat SSE endpoint
│   ├── middleware/                 # Auth middleware
│   ├── services/
│   │   ├── adxService.js          # ADX direct query
│   │   ├── oboService.js          # OBO token exchange
│   │   ├── mcpClientService.js    # MCP server client (injects ADX token)
│   │   └── azureOpenAIService.js  # Azure OpenAI Responses API streaming
│   └── server.js
├── backend-adx-mcp-server/         # Python FastMCP server (ADX tools)
│   └── src/adx_mcp_server/
│       └── server.py              # 5 ADX tools (token-aware)
├── frontend/                       # React application
│   └── src/
│       ├── components/
│       │   ├── QueryInterface.*   # KQL query page
│       │   ├── ChatPage.*         # AI chat page
│       │   ├── ChatMessage.*      # Chat message bubbles
│       │   └── NavBar.*           # Navigation bar
│       ├── services/
│       │   ├── adxService.js      # KQL API client
│       │   └── chatService.js     # SSE chat client
│       └── App.jsx                # Router (/ and /chat)
├── docker-compose.yml
└── README.md
```

## Features

- ✅ Entra ID authentication with MSAL.js
- ✅ Secure On-Behalf-Of (OBO) token exchange
- ✅ Azure Data Explorer KQL query execution
- ✅ **AI Chat page** — natural language ADX queries via Azure OpenAI
- ✅ **MCP tool server** — ADX tools (list tables, schema, run queries, etc.)
- ✅ **End-to-end OBO security** — ADX queries in AI chat run under the user's identity
- ✅ Streaming AI responses via Server-Sent Events (SSE)
- ✅ Rate limiting and security headers
- ✅ Responsive UI with table, JSON, and chat views
- ✅ Error handling and loading states

## MCP Tools Available to AI

The AI chat agent has access to these ADX tools via the MCP server:

| Tool | Description |
|---|---|
| `list_tables` | List all tables in the database |
| `get_table_schema` | Get column names and types for a table |
| `execute_query` | Run a KQL query and return results |
| `get_table_sample` | Sample rows from a table |
| `get_database_info` | Get database metadata |

## Security

- Tokens stored in sessionStorage (managed by MSAL)
- Client secrets never exposed to frontend
- Token validation on every backend request
- **AI chat uses OBO token** — ADX queries in the AI flow run as the authenticated user, not as the backend service identity
- Query sanitization to prevent malicious operations
- Rate limiting on API endpoints
- CORS configured for specific origins
- Content Security Policy headers

## Troubleshooting

**Authentication fails:**

- Verify app registration redirect URIs match
- Check that frontend scope matches backend exposed API
- Ensure admin consent granted for ADX permissions

**OBO flow fails:**

- Verify backend client secret is correct
- Check that `knownClientApplications` includes frontend client ID
- Ensure backend has delegated permissions for ADX

**Query execution fails:**

- Verify ADX cluster URL and database name
- Check that backend app has appropriate ADX permissions
- Ensure query syntax is valid KQL

**AI Chat not responding:**

- Confirm the MCP server is running (`uv run adx-mcp-server` in `backend-adx-mcp-server/`)
- Check `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, and `AZURE_OPENAI_DEPLOYMENT` are set in `backend/.env`
- Verify `ADX_MCP_SERVER_URL` points to the running MCP server
- Check backend logs for tool call errors

## Additional Resources

- [Backend Documentation](backend/README.md)
- [Frontend Documentation](frontend/README.md)
- [Azure Setup Guide](SETUP.md)

## License

MIT
