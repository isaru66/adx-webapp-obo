# Backend API

Express.js backend API that handles authentication token validation, On-Behalf-Of (OBO) token exchange, and Azure Data Explorer queries.

## Architecture

The backend acts as a secure middleware layer between the React frontend and Azure Data Explorer:

1. **Token Validation**: Validates Azure AD Bearer tokens from frontend
2. **OBO Flow**: Exchanges user tokens for ADX-scoped tokens
3. **Query Execution**: Executes KQL queries against ADX
4. **Security**: Implements rate limiting, query validation, and security headers

## Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
# Azure AD Configuration
TENANT_ID=your-tenant-id-here
BACKEND_CLIENT_ID=your-backend-app-client-id
BACKEND_CLIENT_SECRET=your-backend-app-client-secret

# Azure Data Explorer Configuration
ADX_CLUSTER_URL=https://yourcluster.region.kusto.windows.net
ADX_DATABASE=your-database-name

# Server Configuration
PORT=5000
NODE_ENV=development

# CORS Configuration
FRONTEND_URL=http://localhost:3000
```

## Installation

```bash
npm install
```

## Running Locally

**Development mode (with auto-restart):**

```bash
npm run dev
```

**Production mode:**

```bash
npm start
```

The server will start on `http://localhost:5000`.

## API Endpoints

### Health Check

```http
GET /health
```

Returns server health status.

**Response:**

```json
{
  "status": "ok",
  "timestamp": "2026-02-14T10:30:00.000Z"
}
```

### Execute Query

```http
POST /api/query
Authorization: Bearer <access_token>
Content-Type: application/json
```

Executes a KQL query against Azure Data Explorer.

**Request Body:**

```json
{
  "query": "TableName | take 10"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "columns": [{ "name": "ColumnName", "type": "string" }],
    "rows": [{ "ColumnName": "value1" }, { "ColumnName": "value2" }],
    "rowCount": 2
  },
  "timestamp": "2026-02-14T10:30:00.000Z"
}
```

**Error Response (400/401/500):**

```json
{
  "error": "Error message",
  "details": "Detailed error information (dev only)",
  "timestamp": "2026-02-14T10:30:00.000Z"
}
```

## Project Structure

```
backend/
├── controllers/
│   └── queryController.js     # Query execution logic
├── middleware/
│   └── authMiddleware.js      # Token validation
├── services/
│   ├── oboService.js          # OBO token exchange
│   └── adxClient.js           # ADX query execution
├── tests/                     # Unit and integration tests
├── .env.example               # Environment template
├── package.json
└── server.js                  # Express app entry point
```

## Security Features

### Token Validation

- Validates Bearer token signature and claims
- Verifies token audience matches backend client ID
- Checks token issuer matches Azure AD tenant

### Query Validation

- Minimum/maximum query length checks
- Blocks dangerous operations: `drop`, `delete`, `alter`, `create`
- Input sanitization

### Rate Limiting

- 10 requests per minute per IP address
- Prevents abuse and excessive ADX usage

### Security Headers

- Helmet.js for secure HTTP headers
- CORS restricted to frontend origin

## On-Behalf-Of (OBO) Flow

The OBO flow allows the backend to access ADX on behalf of the authenticated user:

1. Frontend sends user's access token (audience: Backend API)
2. Backend validates token
3. Backend calls Microsoft identity platform with:
   - User's token
   - Backend client ID + secret
   - Requested scope: ADX
4. Backend receives new token with ADX audience
5. Backend uses token to query ADX

**Implementation:** See [services/oboService.js](services/oboService.js)

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test -- oboService.test.js
```

## Debugging

Use VS Code launch configuration (see `.vscode/launch.json`):

1. Open VS Code
2. Set breakpoints in code
3. Press F5 or select "Debug Backend" from Run menu
4. Server starts with debugger attached

## Common Issues

**Token validation fails:**

- Ensure `TENANT_ID` and `BACKEND_CLIENT_ID` are correct
- Verify token is sent in `Authorization: Bearer <token>` format

**OBO flow fails:**

- Check `BACKEND_CLIENT_SECRET` is valid
- Verify backend app has delegated permissions for ADX
- Ensure user has consented to permissions

**ADX connection fails:**

- Verify `ADX_CLUSTER_URL` format (no trailing slash)
- Check backend app has permissions on ADX database
- Test connection with Azure Portal

## Dependencies

Key dependencies:

- `express`: Web framework
- `@azure/identity`: Azure authentication (OBO flow)
- `azure-kusto-data`: ADX client library
- `passport-azure-ad`: Azure AD token validation
- `helmet`: Security headers
- `express-rate-limit`: Rate limiting

## Production Deployment

For production deployment:

1. Use Azure Key Vault for secrets
2. Enable Application Insights for monitoring
3. Use managed identity where possible
4. Configure proper CORS origins
5. Enable HTTPS only
6. Set `NODE_ENV=production`

## Additional Resources

- [Microsoft Identity Platform OBO Flow](https://docs.microsoft.com/en-us/azure/active-directory/develop/v2-oauth2-on-behalf-of-flow)
- [Azure Data Explorer Documentation](https://docs.microsoft.com/en-us/azure/data-explorer/)
- [Express.js Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
