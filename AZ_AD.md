# Azure AD App Registration with Azure CLI

Complete Azure CLI commands to automate the registration of both backend and frontend applications for this project.

## Prerequisites

Azure CLI must be installed. Verify with: `az --version`

```bash
# Login to Azure
az login

# Set your subscription (optional, if you have multiple)
az account set --subscription "Your Subscription Name"

# Get your tenant ID
TENANT_ID=$(az account show --query tenantId -o tsv)
echo "Tenant ID: $TENANT_ID"
```

## Step 1: Register Backend API Application

```bash
# Create backend app registration
az ad app create \
  --display-name "adx-webapp-obo-backend-api" \
  --sign-in-audience "AzureADMyOrg" \
  --enable-access-token-issuance false \
  --enable-id-token-issuance false

# Get the backend app ID (save this!)
BACKEND_APP_ID=$(az ad app list --display-name "adx-webapp-obo-backend-api" --query "[0].appId" -o tsv)
echo "Backend App ID: $BACKEND_APP_ID"

# Set the Application ID URI (required to expose API)
az ad app update \
  --id $BACKEND_APP_ID \
  --identifier-uris "api://$BACKEND_APP_ID"

# Create the access_as_user scope
# Note: This requires creating the scope in the app manifest
az ad app update \
  --id $BACKEND_APP_ID \
  --set "api.oauth2PermissionScopes=[{
    \"id\": \"$(uuidgen)\",
    \"adminConsentDescription\": \"Allow the application to access the API on behalf of the signed-in user\",
    \"adminConsentDisplayName\": \"Access API as user\",
    \"isEnabled\": true,
    \"type\": \"User\",
    \"userConsentDescription\": \"Allow the application to access the API on your behalf\",
    \"userConsentDisplayName\": \"Access API as your user\",
    \"value\": \"access_as_user\"
  }]"

# Create a service principal for the backend app
az ad sp create --id $BACKEND_APP_ID

# Create client secret for backend (save this immediately!)
BACKEND_SECRET=$(az ad app credential reset \
  --id $BACKEND_APP_ID \
  --append \
  --display-name "Backend OBO Secret" \
  --years 1 \
  --query password -o tsv)

echo "Backend Client Secret (SAVE THIS NOW!): $BACKEND_SECRET"

# Add Azure Data Explorer API permission
# First, get the ADX service principal ID
ADX_SP_ID=$(az ad sp list --display-name "Azure Data Explorer" --query "[0].appId" -o tsv)
echo "Azure Data Explorer App ID: $ADX_SP_ID"

# Add the delegated permission for ADX (user_impersonation)
az ad app permission add \
  --id $BACKEND_APP_ID \
  --api $ADX_SP_ID \
  --api-permissions e03f2609-c783-4eff-98c4-fae8e1747c33=Scope

# Grant admin consent for ADX permission (requires admin privileges)
az ad app permission admin-consent --id $BACKEND_APP_ID

echo "Backend app registration completed!"
echo "Backend App ID: $BACKEND_APP_ID"
echo "Tenant ID: $TENANT_ID"
```

## Step 2: Register Frontend SPA Application

```bash
# Create frontend app registration with SPA platform
az ad app create \
  --display-name "adx-webapp-obo-frontend-spa" \
  --sign-in-audience "AzureADMyOrg" \
  --web-redirect-uris \
  --spa-redirect-uris "http://localhost:3000" \
  --enable-access-token-issuance false \
  --enable-id-token-issuance true

# Get the frontend app ID
FRONTEND_APP_ID=$(az ad app list --display-name "adx-webapp-obo-frontend-spa" --query "[0].appId" -o tsv)
echo "Frontend App ID: $FRONTEND_APP_ID"

# Create a service principal for the frontend app
az ad sp create --id $FRONTEND_APP_ID

# Get the scope ID from the backend app
BACKEND_SCOPE_ID=$(az ad app show --id $BACKEND_APP_ID --query "api.oauth2PermissionScopes[0].id" -o tsv)

# Add permission to access backend API
az ad app permission add \
  --id $FRONTEND_APP_ID \
  --api $BACKEND_APP_ID \
  --api-permissions "${BACKEND_SCOPE_ID}=Scope"

# Optional: Grant admin consent for backend API permission
az ad app permission admin-consent --id $FRONTEND_APP_ID

echo "Frontend app registration completed!"
echo "Frontend App ID: $FRONTEND_APP_ID"
```

## Step 3: Link Frontend to Backend (Enable Pre-consent)

This allows the frontend to automatically consent on behalf of the user during the OBO flow.

```bash
# Update backend manifest to include frontend in knownClientApplications
az ad app update \
  --id $BACKEND_APP_ID \
  --set "api.knownClientApplications=[\"$FRONTEND_APP_ID\"]"

echo "Frontend linked to backend via knownClientApplications"
```

## Step 4: Grant Backend Permissions on Azure Data Explorer

```bash
# Get your ADX cluster and database names
ADX_CLUSTER_NAME="yourcluster"
ADX_DATABASE_NAME="yourdatabase"
ADX_RESOURCE_GROUP="your-resource-group"

# Add backend app as database viewer
az kusto database-principal-assignment create \
  --cluster-name $ADX_CLUSTER_NAME \
  --database-name $ADX_DATABASE_NAME \
  --resource-group $ADX_RESOURCE_GROUP \
  --principal-assignment-name "backend-api-viewer" \
  --principal-id $BACKEND_APP_ID \
  --principal-type "App" \
  --role "Viewer" \
  --tenant-id $TENANT_ID

echo "Backend app granted Viewer access to ADX database"
```

### Alternative: Using KQL Commands

If the above command doesn't work, connect to your ADX cluster and run:

```kql
.add database ['yourdatabase'] viewers ('aadapp=BACKEND_APP_ID;TENANT_ID') 'Backend API App'
```

## Step 5: Create Environment Variable Files

```bash
# Create backend .env file
cat > backend/.env << EOF
TENANT_ID=$TENANT_ID
BACKEND_CLIENT_ID=$BACKEND_APP_ID
BACKEND_CLIENT_SECRET=$BACKEND_SECRET
ADX_CLUSTER_URL=https://$ADX_CLUSTER_NAME.region.kusto.windows.net
ADX_DATABASE=$ADX_DATABASE_NAME
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
EOF

# Create frontend .env file
cat > frontend/.env << EOF
REACT_APP_CLIENT_ID=$FRONTEND_APP_ID
REACT_APP_TENANT_ID=$TENANT_ID
REACT_APP_BACKEND_CLIENT_ID=$BACKEND_APP_ID
REACT_APP_API_URL=http://localhost:5000
EOF

echo "Environment files created!"
```

## Step 6: Verify Registration

```bash
# List both app registrations
echo "Backend App:"
az ad app show --id $BACKEND_APP_ID --query "{displayName:displayName, appId:appId, identifierUris:identifierUris}" -o table

echo "Frontend App:"
az ad app show --id $FRONTEND_APP_ID --query "{displayName:displayName, appId:appId, replyUrls:web.redirectUris}" -o table

# Check permissions
echo "Backend Permissions:"
az ad app permission list --id $BACKEND_APP_ID -o table

echo "Frontend Permissions:"
az ad app permission list --id $FRONTEND_APP_ID -o table

# Check known client applications
echo "Backend Known Clients:"
az ad app show --id $BACKEND_APP_ID --query "api.knownClientApplications"
```

## Complete Script (All in One)

```bash
#!/bin/bash

# Azure AD App Registration Script for adx-webapp-obo
# Run this script to automatically register both apps

set -e

echo "Starting Azure AD app registration..."

# Login check
az account show > /dev/null 2>&1 || { echo "Please run 'az login' first"; exit 1; }

# Get tenant ID
TENANT_ID=$(az account show --query tenantId -o tsv)
echo "Tenant ID: $TENANT_ID"

# Variables (customize these)
ADX_CLUSTER_NAME="yourcluster"
ADX_DATABASE_NAME="yourdatabase"
ADX_RESOURCE_GROUP="your-resource-group"
ADX_REGION="eastus"

echo "======================================"
echo "Step 1: Creating Backend API App..."
echo "======================================"

# Create backend app
BACKEND_APP_ID=$(az ad app create \
  --display-name "adx-webapp-obo-backend-api" \
  --sign-in-audience "AzureADMyOrg" \
  --query appId -o tsv)

echo "Backend App ID: $BACKEND_APP_ID"

# Set identifier URI
az ad app update --id $BACKEND_APP_ID --identifier-uris "api://$BACKEND_APP_ID"

# Create service principal
az ad sp create --id $BACKEND_APP_ID > /dev/null

# Create client secret
BACKEND_SECRET=$(az ad app credential reset \
  --id $BACKEND_APP_ID \
  --append \
  --display-name "Backend OBO Secret" \
  --years 1 \
  --query password -o tsv)

echo "Backend Client Secret: $BACKEND_SECRET"
echo "⚠️  SAVE THIS SECRET NOW! It won't be shown again."

# Add ADX permission
ADX_SP_ID=$(az ad sp list --display-name "Azure Data Explorer" --query "[0].appId" -o tsv)
az ad app permission add \
  --id $BACKEND_APP_ID \
  --api $ADX_SP_ID \
  --api-permissions e03f2609-c783-4eff-98c4-fae8e1747c33=Scope

# Grant admin consent
az ad app permission admin-consent --id $BACKEND_APP_ID

echo "✓ Backend app configured"

echo "======================================"
echo "Step 2: Creating Frontend SPA App..."
echo "======================================"

# Create frontend app
FRONTEND_APP_ID=$(az ad app create \
  --display-name "adx-webapp-obo-frontend-spa" \
  --sign-in-audience "AzureADMyOrg" \
  --spa-redirect-uris "http://localhost:3000" \
  --enable-id-token-issuance true \
  --query appId -o tsv)

echo "Frontend App ID: $FRONTEND_APP_ID"

# Create service principal
az ad sp create --id $FRONTEND_APP_ID > /dev/null

# Wait for backend scope to be available
sleep 5

# Get backend scope ID
BACKEND_SCOPE_ID=$(az ad app show --id $BACKEND_APP_ID --query "api.oauth2PermissionScopes[0].id" -o tsv)

# Add permission to backend
az ad app permission add \
  --id $FRONTEND_APP_ID \
  --api $BACKEND_APP_ID \
  --api-permissions "${BACKEND_SCOPE_ID}=Scope"

az ad app permission admin-consent --id $FRONTEND_APP_ID

echo "✓ Frontend app configured"

echo "======================================"
echo "Step 3: Linking Apps..."
echo "======================================"

# Link frontend to backend
az ad app update \
  --id $BACKEND_APP_ID \
  --set "api.knownClientApplications=[\"$FRONTEND_APP_ID\"]"

echo "✓ Apps linked"

echo "======================================"
echo "Step 4: Creating .env Files..."
echo "======================================"

# Create backend .env
cat > backend/.env << EOF
TENANT_ID=$TENANT_ID
BACKEND_CLIENT_ID=$BACKEND_APP_ID
BACKEND_CLIENT_SECRET=$BACKEND_SECRET
ADX_CLUSTER_URL=https://${ADX_CLUSTER_NAME}.${ADX_REGION}.kusto.windows.net
ADX_DATABASE=$ADX_DATABASE_NAME
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
EOF

# Create frontend .env
cat > frontend/.env << EOF
REACT_APP_CLIENT_ID=$FRONTEND_APP_ID
REACT_APP_TENANT_ID=$TENANT_ID
REACT_APP_BACKEND_CLIENT_ID=$BACKEND_APP_ID
REACT_APP_API_URL=http://localhost:5000
EOF

echo "✓ Environment files created"

echo "======================================"
echo "Registration Complete!"
echo "======================================"
echo ""
echo "Backend App ID: $BACKEND_APP_ID"
echo "Frontend App ID: $FRONTEND_APP_ID"
echo "Tenant ID: $TENANT_ID"
echo ""
echo "⚠️  Important: Grant the backend app permissions in Azure Data Explorer:"
echo "   Run this KQL command in ADX:"
echo "   .add database ['$ADX_DATABASE_NAME'] viewers ('aadapp=$BACKEND_APP_ID;$TENANT_ID') 'Backend API App'"
echo ""
echo "Next steps:"
echo "1. Grant backend app permissions in your ADX database (see above)"
echo "2. Review backend/.env and frontend/.env files"
echo "3. Run: npm run install:all"
echo "4. Run: npm run dev"
```

## PowerShell Version

For Windows users, here's the PowerShell equivalent:

```powershell
# Login to Azure
az login

# Get tenant ID
$TENANT_ID = az account show --query tenantId -o tsv
Write-Host "Tenant ID: $TENANT_ID"

# Create backend app
$BACKEND_APP_ID = az ad app create `
  --display-name "adx-webapp-obo-backend-api" `
  --sign-in-audience "AzureADMyOrg" `
  --query appId -o tsv

Write-Host "Backend App ID: $BACKEND_APP_ID"

# Set identifier URI
az ad app update --id $BACKEND_APP_ID --identifier-uris "api://$BACKEND_APP_ID"

# Create service principal
az ad sp create --id $BACKEND_APP_ID

# Create client secret
$BACKEND_SECRET = az ad app credential reset `
  --id $BACKEND_APP_ID `
  --append `
  --display-name "Backend OBO Secret" `
  --years 1 `
  --query password -o tsv

Write-Host "Backend Secret: $BACKEND_SECRET" -ForegroundColor Yellow
Write-Host "⚠️  SAVE THIS SECRET NOW!" -ForegroundColor Red

# Add ADX permission
$ADX_SP_ID = az ad sp list --display-name "Azure Data Explorer" --query "[0].appId" -o tsv
az ad app permission add `
  --id $BACKEND_APP_ID `
  --api $ADX_SP_ID `
  --api-permissions e03f2609-c783-4eff-98c4-fae8e1747c33=Scope

az ad app permission admin-consent --id $BACKEND_APP_ID

# Create frontend app
$FRONTEND_APP_ID = az ad app create `
  --display-name "adx-webapp-obo-frontend-spa" `
  --sign-in-audience "AzureADMyOrg" `
  --spa-redirect-uris "http://localhost:3000" `
  --enable-id-token-issuance true `
  --query appId -o tsv

Write-Host "Frontend App ID: $FRONTEND_APP_ID"

# Create service principal
az ad sp create --id $FRONTEND_APP_ID

# Wait for backend scope
Start-Sleep -Seconds 5

# Get backend scope ID
$BACKEND_SCOPE_ID = az ad app show --id $BACKEND_APP_ID --query "api.oauth2PermissionScopes[0].id" -o tsv

# Add permission to backend
az ad app permission add `
  --id $FRONTEND_APP_ID `
  --api $BACKEND_APP_ID `
  --api-permissions "${BACKEND_SCOPE_ID}=Scope"

az ad app permission admin-consent --id $FRONTEND_APP_ID

# Link apps
az ad app update `
  --id $BACKEND_APP_ID `
  --set "api.knownClientApplications=[`"$FRONTEND_APP_ID`"]"

# Create .env files
@"
TENANT_ID=$TENANT_ID
BACKEND_CLIENT_ID=$BACKEND_APP_ID
BACKEND_CLIENT_SECRET=$BACKEND_SECRET
ADX_CLUSTER_URL=https://yourcluster.region.kusto.windows.net
ADX_DATABASE=yourdatabase
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
"@ | Out-File -FilePath "backend\.env" -Encoding utf8

@"
REACT_APP_CLIENT_ID=$FRONTEND_APP_ID
REACT_APP_TENANT_ID=$TENANT_ID
REACT_APP_BACKEND_CLIENT_ID=$BACKEND_APP_ID
REACT_APP_API_URL=http://localhost:5000
"@ | Out-File -FilePath "frontend\.env" -Encoding utf8

Write-Host "✓ Registration Complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Backend App ID: $BACKEND_APP_ID"
Write-Host "Frontend App ID: $FRONTEND_APP_ID"
Write-Host "Tenant ID: $TENANT_ID"
```

## Cleanup (Delete Apps)

If you need to delete the apps and start over:

```bash
# Delete frontend app
az ad app delete --id $FRONTEND_APP_ID

# Delete backend app
az ad app delete --id $BACKEND_APP_ID

echo "Apps deleted"
```

## Troubleshooting

**"Insufficient privileges to complete the operation"**

- Ensure you have Application Administrator role in Azure AD
- Or ask your admin to run these commands

**"The property value length is invalid"**

- The scope definition might be too long
- Use Azure Portal to manually create the scope instead

**"Request_UnsupportedQuery"**

- Some queries might not be supported in all Azure CLI versions
- Update Azure CLI: `az upgrade`

**Permission not found after creation**

- Wait a few seconds between creating the scope and adding permissions
- Azure AD needs time to propagate changes

## Additional Resources

- [Azure CLI App Registration Reference](https://docs.microsoft.com/en-us/cli/azure/ad/app)
- [Azure AD Graph API Permissions](https://docs.microsoft.com/en-us/graph/permissions-reference)
- [MSAL.js Documentation](https://github.com/AzureAD/microsoft-authentication-library-for-js)
