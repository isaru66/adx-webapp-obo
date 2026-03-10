# Azure Data Explorer Query Tool

A React application with Entra ID (Azure AD) authentication that uses On-Behalf-Of (OBO) flow to securely query Azure Data Explorer.

## Architecture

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

**Flow:**

1. User authenticates in React app via MSAL.js
2. React receives access token (audience: Backend API)
3. React sends query request to backend with Bearer token
4. Backend validates token and performs OBO flow
5. Backend receives ADX token from Entra ID
6. Backend queries ADX with new token
7. Backend returns results to React

## Prerequisites

- **Node.js**: v18.x or higher
- **Azure Subscription** with permissions to create:
  - 2 App Registrations (Frontend SPA + Backend API)
  - Azure Data Explorer cluster and database
- **VS Code** with GitHub Copilot (recommended for development)

## Quick Start

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

**Backend**: Copy `backend/.env.example` to `backend/.env` and fill in:

- `TENANT_ID`: Your Azure AD tenant ID
- `BACKEND_CLIENT_ID`: Backend app registration client ID
- `BACKEND_CLIENT_SECRET`: Backend app registration secret
- `ADX_CLUSTER_URL`: Your ADX cluster URL
- `ADX_DATABASE`: Your ADX database name

**Frontend**: Copy `frontend/.env.example` to `frontend/.env` and fill in:

- `REACT_APP_CLIENT_ID`: Frontend app registration client ID
- `REACT_APP_TENANT_ID`: Your Azure AD tenant ID
- `REACT_APP_BACKEND_CLIENT_ID`: Backend app registration client ID

### 3. Setup Azure Resources

Follow instructions in [SETUP.md](SETUP.md) to configure:

- Frontend SPA app registration
- Backend API app registration with OBO permissions
- ADX database permissions

### 4. Run the Application

**Development (both services):**

```bash
npm run dev
```

**Or run separately:**

Backend:

```bash
cd backend
npm run dev
```

Frontend:

```bash
cd frontend
npm start
```

- Backend: http://localhost:5000
- Frontend: http://localhost:3000

## Project Structure

```
webapp-obo/
├── backend/                    # Express API server
│   ├── controllers/           # Request handlers
│   ├── middleware/            # Auth middleware
│   ├── services/              # Business logic (OBO, ADX)
│   └── server.js              # Entry point
├── frontend/                   # React application
│   ├── public/                # Static assets
│   └── src/
│       ├── components/        # React components
│       ├── config/            # MSAL configuration
│       └── services/          # API services
├── .gitignore
├── package.json               # Root package with scripts
└── README.md
```

## Features

- ✅ Entra ID authentication with MSAL.js
- ✅ Secure On-Behalf-Of token exchange
- ✅ Azure Data Explorer query execution
- ✅ Rate limiting and security headers
- ✅ Query validation and sanitization
- ✅ Responsive UI with table and JSON views
- ✅ Error handling and loading states

## Security

- Tokens stored in sessionStorage (managed by MSAL)
- Client secrets never exposed to frontend
- Token validation on backend
- Query sanitization to prevent malicious operations
- Rate limiting on API endpoints
- CORS configured for specific origins
- Content Security Policy headers

## Development with GitHub Copilot

This project is optimized for development with GitHub Copilot:

- Use inline suggestions for code completion
- Ask Copilot Chat for code explanations
- Use Agent sessions for complex tasks like:
  - "Generate tests for the OBO service"
  - "Refactor error handling across components"
  - "Add logging to all API endpoints"

## Testing

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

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

## Additional Resources

- [Backend Documentation](backend/README.md)
- [Frontend Documentation](frontend/README.md)
- [Azure Setup Guide](SETUP.md)

## License

MIT
