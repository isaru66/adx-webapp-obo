# Azure Setup Guide

Complete guide for configuring Azure resources required for the application.

## Prerequisites

- Azure subscription with permissions to create app registrations
- Azure CLI installed (optional but recommended)
- Access to Azure Data Explorer cluster

## Overview

You need to create:

1. **Frontend SPA App Registration** - For React app authentication
2. **Backend API App Registration** - For backend API with OBO flow
3. **ADX Database Permissions** - For querying data

---

## Step 1: Create Backend API App Registration

The backend API must be registered first to expose the API scope.

### Using Azure Portal

1. Navigate to **Azure Portal** → **Azure Active Directory** → **App registrations**
2. Click **New registration**
3. Fill in details:
   - **Name**: `webapp-obo-backend-api`
   - **Supported account types**: Single tenant
   - **Redirect URI**: Leave empty (not needed for API)
4. Click **Register**

5. **Note the values** from Overview page:
   - **Application (client) ID** → Use as `BACKEND_CLIENT_ID`
   - **Directory (tenant) ID** → Use as `TENANT_ID`

### Expose an API

6. Go to **Expose an API** → Click **Add a scope**
7. Click **Save and continue** on the Application ID URI prompt (accepts default)
8. Create a scope:
   - **Scope name**: `access_as_user`
   - **Who can consent**: Admins and users
   - **Admin consent display name**: `Access API as user`
   - **Admin consent description**: `Allows the app to access the API on behalf of the signed-in user`
   - **User consent display name**: `Access API as your user`
   - **User consent description**: `Allows the app to access the API on your behalf`
   - **State**: Enabled
9. Click **Add scope**

### Add API Permissions (for ADX)

10. Go to **API permissions** → **Add a permission**
11. Select **APIs my organization uses** → Search for **Azure Data Explorer**
12. Select **Delegated permissions** → Check **user_impersonation**
13. Click **Add permissions**
14. Click **Grant admin consent for [Tenant Name]** (requires admin)

### Create Client Secret

15. Go to **Certificates & secrets** → **New client secret**
16. Description: `Backend OBO Secret`
17. Expires: Choose appropriate timeframe
18. Click **Add**
19. **Copy the secret value immediately** → Use as `BACKEND_CLIENT_SECRET`

### Using Azure CLI

```bash
# Create backend app registration
az ad app create \
  --display-name webapp-obo-backend-api \
  --sign-in-audience AzureADMyOrg

# Note the appId from output
BACKEND_APP_ID="<appId from output>"

# Get tenant ID
TENANT_ID=$(az account show --query tenantId -o tsv)

# Expose API with scope
az ad app update \
  --id $BACKEND_APP_ID \
  --identifier-uris "api://$BACKEND_APP_ID"

# Add Azure Data Explorer permission
# Find ADX service principal ID
ADX_SP_ID=$(az ad sp list --display-name "Azure Data Explorer" --query [0].appId -o tsv)

# Add permission
az ad app permission add \
  --id $BACKEND_APP_ID \
  --api $ADX_SP_ID \
  --api-permissions e03f2609-c783-4eff-98c4-fae8e1747c33=Scope

# Grant admin consent
az ad app permission admin-consent --id $BACKEND_APP_ID

# Create client secret
az ad app credential reset \
  --id $BACKEND_APP_ID \
  --append \
  --display-name "Backend OBO Secret"
```

---

## Step 2: Create Frontend SPA App Registration

### Using Azure Portal

1. Navigate to **Azure Active Directory** → **App registrations**
2. Click **New registration**
3. Fill in details:
   - **Name**: `webapp-obo-frontend-spa`
   - **Supported account types**: Single tenant
   - **Redirect URI**:
     - Platform: **Single-page application (SPA)**
     - URI: `http://localhost:3000` (add production URL later)
4. Click **Register**

5. **Note the Application (client) ID** → Use as `REACT_APP_CLIENT_ID`

### Configure Authentication

6. Go to **Authentication**
7. Under **Single-page application**, add redirect URIs:
   - `http://localhost:3000`
   - (Add production URL when deploying)
8. Under **Implicit grant and hybrid flows**: Leave unchecked (not needed for Auth Code + PKCE)
9. Click **Save**

### Add API Permissions

10. Go to **API permissions** → **Add a permission**
11. Click **APIs my organization uses** tab
12. Search for `webapp-obo-backend-api` (or your backend app name)
13. Select it
14. Check **Delegated permissions** → `access_as_user`
15. Click **Add permissions**
16. (Optional) Grant admin consent

### Using Azure CLI

```bash
# Create frontend app registration
az ad app create \
  --display-name webapp-obo-frontend-spa \
  --sign-in-audience AzureADMyOrg \
  --web-redirect-uris http://localhost:3000 \
  --enable-id-token-issuance false \
  --enable-access-token-issuance false \
  --public-client-redirect-uris [] \
  --spa-redirect-uris http://localhost:3000

# Note the appId
FRONTEND_APP_ID="<appId from output>"

# Add permission to backend API
az ad app permission add \
  --id $FRONTEND_APP_ID \
  --api $BACKEND_APP_ID \
  --api-permissions <access_as_user scope ID>=Scope
```

---

## Step 3: Link Frontend and Backend (Important!)

For the OBO flow to work automatically without additional consent, add the frontend as a known client application.

### Update Backend Manifest

1. Go to backend app registration → **Manifest**
2. Find the `knownClientApplications` property (empty array by default)
3. Add the frontend app's client ID:

```json
"knownClientApplications": [
  "<FRONTEND_APP_CLIENT_ID>"
]
```

4. Click **Save**

### Using Azure CLI

```bash
# Get current manifest
az ad app show --id $BACKEND_APP_ID > manifest.json

# Edit manifest.json - add frontend client ID to knownClientApplications

# Update
az ad app update --id $BACKEND_APP_ID --set knownClientApplications="['$FRONTEND_APP_ID']"
```

---

## Step 4: Configure Azure Data Explorer Permissions

Grant the backend app registration permissions to query your ADX database.

### Using Azure Portal

1. Navigate to your **Azure Data Explorer** cluster
2. Go to **Databases** → Select your database
3. Click **Permissions**
4. Click **Add** → **Viewer** (or appropriate role)
5. Search for `webapp-obo-backend-api`
6. Select it and click **Select**

### Using Azure CLI / KQL

```bash
# Connect to your ADX cluster
az kusto cluster start --name <cluster-name> --resource-group <rg-name>
```

Or execute KQL command in ADX:

```kql
.add database <DatabaseName> viewers ('aadapp=<BACKEND_APP_CLIENT_ID>;<TENANT_ID>') 'Backend API App'
```

---

## Step 5: Summary of Values

After completing the setup, you should have:

### Backend .env

```env
TENANT_ID=<from AAD overview>
BACKEND_CLIENT_ID=<backend app client ID>
BACKEND_CLIENT_SECRET=<backend app secret>
ADX_CLUSTER_URL=https://<cluster>.<region>.kusto.windows.net
ADX_DATABASE=<database name>
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### Frontend .env

```env
REACT_APP_CLIENT_ID=<frontend app client ID>
REACT_APP_TENANT_ID=<from AAD overview>
REACT_APP_BACKEND_CLIENT_ID=<backend app client ID>
REACT_APP_API_URL=http://localhost:5000
```

---

## Verification Checklist

- [ ] Backend app registration created
- [ ] Backend exposes `access_as_user` scope
- [ ] Backend has delegated permission for ADX with admin consent
- [ ] Backend has client secret created
- [ ] Frontend app registration created
- [ ] Frontend has SPA redirect URI configured
- [ ] Frontend has permission to backend scope
- [ ] Backend manifest includes frontend in `knownClientApplications`
- [ ] Backend app has permissions on ADX database
- [ ] All environment variables configured
- [ ] Both .env files created (not committed to git)

---

## Testing the Configuration

### Test Backend Authentication

```bash
# Get token for backend (using client credentials - for testing only)
curl -X POST "https://login.microsoftonline.com/$TENANT_ID/oauth2/v2.0/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials&client_id=$BACKEND_CLIENT_ID&client_secret=$BACKEND_CLIENT_SECRET&scope=https://<cluster>.kusto.windows.net/.default"
```

### Test Frontend Authentication

1. Start both frontend and backend
2. Navigate to http://localhost:3000
3. Click "Sign in with Entra ID"
4. Sign in with an Azure AD user
5. Verify you're redirected back and see query interface

### Test End-to-End Flow

1. After signing in, enter a test query:

```kql
<YourTableName> | take 5
```

2. Click "Execute Query"
3. Verify results display

If errors occur, check:

- Browser console for MSAL errors
- Backend logs for OBO flow errors
- Network tab for API request/response details

---

## Production Deployment Updates

When deploying to production:

### Frontend App Registration

- Add production redirect URI: `https://yourdomain.com`
- Update CORS allowed origins in backend

### Backend App Registration

- Rotate client secrets regularly
- Store secrets in Azure Key Vault
- Use managed identities where possible

### Environment Variables

- Use Azure App Service Configuration
- Use Azure Key Vault references
- Enable application insights

---

## Troubleshooting

**"AADSTS65001: The user or administrator has not consented to use the application"**

- Grant admin consent for API permissions
- Ensure `knownClientApplications` is configured

**"AADSTS50146: This application is required to be configured with an application-specific signing key"**

- Backend needs to expose API before frontend can reference it

**"Access token validation failure. Invalid audience"**

- Token is issued for wrong audience
- Verify scope in frontend: `api://{BACKEND_CLIENT_ID}/access_as_user`

**OBO flow fails with "AADSTS65001"**

- Backend doesn't have delegated permissions for ADX
- Admin consent not granted

**"Insufficient privileges to complete the operation"**

- Backend app doesn't have permissions on ADX database
- Grant Viewer (or appropriate) role in ADX

---

## Additional Resources

- [Microsoft Identity Platform Documentation](https://docs.microsoft.com/en-us/azure/active-directory/develop/)
- [On-Behalf-Of Flow](https://docs.microsoft.com/en-us/azure/active-directory/develop/v2-oauth2-on-behalf-of-flow)
- [MSAL.js Configuration](https://github.com/AzureAD/microsoft-authentication-library-for-js/tree/dev/lib/msal-browser)
- [Azure Data Explorer Permissions](https://docs.microsoft.com/en-us/azure/data-explorer/manage-database-permissions)
