# Quick Start Guide

Get the application running in 5 minutes!

## Prerequisites Checklist

- [ ] Node.js v18+ installed
- [ ] Azure subscription with permissions
- [ ] GitHub Copilot subscription (optional but recommended)
- [ ] VS Code installed

## Step 1: Clone and Install (2 minutes)

```bash
cd c:\DEV\temp\webapp-obo

# Install all dependencies
npm run install:all
```

## Step 2: Configure Azure (3 minutes if already done)

If you haven't set up Azure resources yet, see [SETUP.md](SETUP.md) for detailed instructions.

**Quick checklist:**

- [ ] Created 2 app registrations (Frontend SPA + Backend API)
- [ ] Backend exposes `access_as_user` scope
- [ ] Frontend has permission to backend scope
- [ ] Backend has ADX delegated permission with admin consent
- [ ] Backend has client secret
- [ ] Backend app has permissions on ADX database
- [ ] Added frontend to backend's `knownClientApplications`

## Step 3: Configure Environment Variables (2 minutes)

### Backend Configuration

1. Copy example:

   ```bash
   cd backend
   copy .env.example .env
   ```

2. Edit `backend/.env` with your values:
   ```env
   TENANT_ID=<your-tenant-id>
   BACKEND_CLIENT_ID=<backend-app-client-id>
   BACKEND_CLIENT_SECRET=<backend-app-client-secret>
   ADX_CLUSTER_URL=https://<cluster>.<region>.kusto.windows.net
   ADX_DATABASE=<database-name>
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:3000
   ```

### Frontend Configuration

1. Copy example:

   ```bash
   cd ../frontend
   copy .env.example .env
   ```

2. Edit `frontend/.env` with your values:
   ```env
   REACT_APP_CLIENT_ID=<frontend-app-client-id>
   REACT_APP_TENANT_ID=<your-tenant-id>
   REACT_APP_BACKEND_CLIENT_ID=<backend-app-client-id>
   REACT_APP_API_URL=http://localhost:5000
   ```

## Step 4: Run the Application (1 minute)

### Option A: Run Both Services Together

```bash
# From root directory
npm run dev
```

### Option B: Run Separately (Recommended for Development)

**Terminal 1 - Backend:**

```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm start
```

### Verify Services are Running

- Backend: http://localhost:5000/health
- Frontend: http://localhost:3000

## Step 5: Test the Application

1. Open http://localhost:3000 in your browser
2. Click **"Sign in with Entra ID"**
3. Authenticate with your Azure AD account
4. Enter a test KQL query:
   ```kql
   YourTableName | take 10
   ```
5. Click **"Execute Query"**
6. View results in table or JSON format

## Troubleshooting Quick Fixes

### Frontend won't start

```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
npm start
```

### Backend won't start

```bash
cd backend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Authentication fails

1. Clear browser cache and sessionStorage
2. Verify redirect URI in app registration: `http://localhost:3000`
3. Check that all environment variables are set correctly
4. Ensure scope format: `api://<BACKEND_CLIENT_ID>/access_as_user`

### OBO flow fails

1. Verify backend has ADX delegated permission
2. Check admin consent was granted
3. Confirm `knownClientApplications` includes frontend client ID
4. Review backend console logs for detailed error

### Can't query ADX

1. Verify ADX cluster URL has no trailing slash
2. Check backend app has permissions on database
3. Test query in ADX portal first to verify syntax
4. Review backend logs for ADX-specific errors

## Next Steps

### Development Workflow

1. **Setup VS Code**: Follow [VSCODE_SETUP.md](VSCODE_SETUP.md)
2. **Install GitHub Copilot**: Enhance development with AI assistance
3. **Review Documentation**:
   - [Backend README](backend/README.md)
   - [Frontend README](frontend/README.md)
   - [Azure Setup](SETUP.md)

### Common Development Tasks

**Add a new API endpoint:**

```bash
# Use GitHub Copilot Chat
"Add a new endpoint to get query history from ADX"
```

**Modify query validation:**

```bash
# Edit backend/services/adxClient.js
# Use Copilot inline suggestions for validation logic
```

**Update UI components:**

```bash
# Edit frontend/src/components/
# Use Copilot to generate component code
```

**Run tests:**

```bash
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

### Debug with VS Code

1. Open project in VS Code
2. Press **F5**
3. Select **"Debug Full Stack"**
4. Set breakpoints and debug both frontend and backend

### Deploy to Production

See deployment guides:

- Azure Static Web Apps for frontend
- Azure App Service for backend
- Use Azure Key Vault for secrets
- Configure production redirect URIs
- Enable Application Insights

## Getting Help

1. **Check Logs**:
   - Backend: Terminal running `npm run dev`
   - Frontend: Browser console (F12)

2. **Use GitHub Copilot**:
   - Open Copilot Chat in VS Code
   - Ask specific questions about errors

3. **Review Documentation**:
   - [README.md](README.md) - Overview
   - [SETUP.md](SETUP.md) - Azure configuration
   - [VSCODE_SETUP.md](VSCODE_SETUP.md) - VS Code setup

4. **Common Issues**: See troubleshooting sections in:
   - [Backend README](backend/README.md)
   - [Frontend README](frontend/README.md)

## Architecture Quick Reference

```
User → React SPA (MSAL) → Express Backend → Entra ID (OBO) → Azure Data Explorer
                ↓                  ↓
           sessionStorage    Token Validation
```

**Token Flow:**

1. User authenticates → Entra ID
2. Frontend receives token (audience: Backend API)
3. Frontend calls backend with Bearer token
4. Backend validates token
5. Backend performs OBO to get ADX token
6. Backend queries ADX
7. Results returned to frontend

## Quick Commands Reference

```bash
# Install all dependencies
npm run install:all

# Run both services
npm run dev

# Run backend only
cd backend && npm run dev

# Run frontend only
cd frontend && npm start

# Run tests
npm test

# Build frontend for production
cd frontend && npm run build

# Check backend health
curl http://localhost:5000/health
```

## Project Structure at a Glance

```
webapp-obo/
├── backend/              # Express API
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Auth middleware
│   ├── services/        # OBO + ADX logic
│   └── server.js        # Entry point
├── frontend/            # React SPA
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── config/      # MSAL config
│   │   └── services/    # API calls
│   └── public/
├── .vscode/             # VS Code configuration
├── README.md            # Main documentation
├── SETUP.md             # Azure setup guide
├── VSCODE_SETUP.md      # VS Code setup guide
└── QUICKSTART.md        # This file
```

---

**You're ready to go!** 🚀

Start with `npm run dev` and open http://localhost:3000
