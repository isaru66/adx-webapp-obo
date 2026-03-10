# Frontend Application

React single-page application with Microsoft Entra ID (Azure AD) authentication using MSAL.js for querying Azure Data Explorer.

## Features

- **Entra ID Authentication**: Login/logout via MSAL.js with Authorization Code Flow + PKCE
- **Query Interface**: Text area for entering raw KQL queries
- **Results Display**: Toggle between table and JSON views
- **Error Handling**: User-friendly error messages with automatic retry
- **Loading States**: Visual feedback during authentication and API calls

## Environment Variables

Create a `.env` file in the frontend directory:

```env
# Azure AD Configuration
REACT_APP_CLIENT_ID=your-frontend-app-client-id
REACT_APP_TENANT_ID=your-tenant-id-here
REACT_APP_BACKEND_CLIENT_ID=your-backend-app-client-id

# Backend API Configuration
REACT_APP_API_URL=http://localhost:5000
```

## Installation

```bash
npm install
```

## Running Locally

**Development mode:**

```bash
npm start
```

Opens http://localhost:3000 in your browser. Hot reload enabled.

**Build for production:**

```bash
npm run build
```

Creates optimized production build in `build/` directory.

**Run tests:**

```bash
npm test
```

## Project Structure

```
frontend/
├── public/
│   └── index.html              # HTML template with CSP
└── src/
    ├── components/
    │   ├── LoginButton.jsx     # Authentication UI
    │   ├── QueryInterface.jsx  # Query input form
    │   ├── ResultsDisplay.jsx  # Results table/JSON view
    │   └── ErrorMessage.jsx    # Error display
    ├── config/
    │   └── authConfig.js       # MSAL configuration
    ├── services/
    │   ├── authService.js      # Token acquisition
    │   └── adxService.js       # Backend API calls
    ├── App.jsx                 # Main app component
    ├── App.css                 # Global styles
    ├── index.js                # Entry point
    └── index.css               # Base styles
```

## MSAL Configuration

Authentication is configured in [src/config/authConfig.js](src/config/authConfig.js):

```javascript
{
  auth: {
    clientId: process.env.REACT_APP_CLIENT_ID,
    authority: "https://login.microsoftonline.com/{tenant}",
    redirectUri: window.location.origin
  },
  cache: {
    cacheLocation: "sessionStorage",  // More secure than localStorage
    storeAuthStateInCookie: false
  }
}
```

**Scopes requested:**

- `api://{BACKEND_CLIENT_ID}/access_as_user` - Access to backend API

## Authentication Flow

1. User clicks "Sign in with Entra ID"
2. MSAL redirects to Azure AD login page
3. User authenticates and consents to permissions
4. MSAL receives authorization code
5. MSAL exchanges code for access token
6. Token stored in sessionStorage
7. App shows query interface

## API Integration

The frontend communicates with the backend via [src/services/adxService.js](src/services/adxService.js):

**Token Acquisition:**

1. Attempts silent token acquisition (`acquireTokenSilent`)
2. Falls back to popup if interaction required
3. Attaches token as Bearer in Authorization header

**Query Execution:**

```javascript
POST /api/query
Authorization: Bearer <token>
Content-Type: application/json

{
  "query": "TableName | take 10"
}
```

## Components

### LoginButton

- Displays sign in/out button
- Shows user name when authenticated
- Handles login/logout flows

### QueryInterface

- KQL query input textarea
- Execute and Clear buttons
- Loading state during execution
- Integrates with ResultsDisplay and ErrorMessage

### ResultsDisplay

- Table view with sticky headers
- JSON view with syntax highlighting
- Toggle between views
- Shows column names and types
- Displays row count

### ErrorMessage

- Dismissible error alerts
- User-friendly error messages
- Animated entrance

## Styling

- CSS modules for component-specific styles
- Global styles in App.css
- Responsive design for mobile/desktop
- Microsoft Fluent design system influence

## Security

### Token Storage

- Tokens stored in sessionStorage (MSAL managed)
- Automatically cleared on browser close
- Never exposed to console or logs

### Content Security Policy

CSP headers in index.html restrict:

- Script sources to self and inline
- Style sources to self and inline
- Connect sources to ADX, Entra ID, and backend
- Prevents XSS attacks

### HTTPS

- Development: HTTP OK
- Production: HTTPS required
- Configured in deployment

## Testing

```bash
# Run tests in watch mode
npm test

# Run tests with coverage
npm test -- --coverage

# Run tests once (CI)
CI=true npm test
```

**Test Files:**

- Component tests with React Testing Library
- MSAL integration tests
- API service tests with mocked responses

## Troubleshooting

**Login popup blocked:**

- Allow popups for this site
- Or use redirect mode instead: Change `loginPopup` to `loginRedirect`

**Token acquisition fails:**

- Clear browser cache and sessionStorage
- Verify app registration redirect URIs
- Check browser console for MSAL errors

**API calls fail:**

- Check backend is running on correct port
- Verify `REACT_APP_API_URL` matches backend
- Open Network tab to inspect request/response

**CORS errors:**

- Ensure backend CORS allows frontend origin
- Check `FRONTEND_URL` in backend `.env`

## Build and Deployment

### Local Build

```bash
npm run build
```

### Deploy to Azure Static Web Apps

```bash
# Install Azure Static Web Apps CLI
npm install -g @azure/static-web-apps-cli

# Login to Azure
az login

# Deploy
swa deploy --app-location ./build
```

### Environment Variables in Production

Set in Azure Static Web Apps configuration:

- `REACT_APP_CLIENT_ID`
- `REACT_APP_TENANT_ID`
- `REACT_APP_BACKEND_CLIENT_ID`
- `REACT_APP_API_URL` (production backend URL)

## Browser Support

- Chrome/Edge: Latest 2 versions
- Firefox: Latest 2 versions
- Safari: Latest 2 versions

## Performance

- Code splitting enabled
- Lazy loading for components
- MSAL token caching reduces auth calls
- Optimized production build with minification

## Accessibility

- Semantic HTML elements
- ARIA labels on interactive elements
- Keyboard navigation support
- High contrast mode compatible

## GitHub Copilot Tips

Use Copilot to assist with:

- "Add validation to query input"
- "Create a component test for QueryInterface"
- "Refactor error handling to use context"
- "Add loading skeleton to ResultsDisplay"

## Additional Resources

- [MSAL.js Documentation](https://github.com/AzureAD/microsoft-authentication-library-for-js)
- [React Testing Library](https://testing-library.com/react)
- [Create React App](https://create-react-app.dev/)
