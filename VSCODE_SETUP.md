# VS Code Setup Guide with GitHub Copilot

Complete guide for setting up Visual Studio Code with GitHub Copilot for this project.

## Prerequisites

- Visual Studio Code installed
- GitHub account with active Copilot subscription
- Git installed

## Step 1: Install VS Code

Download and install from: https://code.visualstudio.com/

## Step 2: Install Required Extensions

### Method 1: Automatic (Recommended)

Open the project in VS Code, and you'll see a prompt to install recommended extensions. Click "Install All".

### Method 2: Manual Installation

Open VS Code and install these extensions:

1. **GitHub Copilot** (`github.copilot`)
   - Primary AI coding assistant
   - Provides inline code suggestions
2. **GitHub Copilot Chat** (`github.copilot-chat`)
   - Conversational AI interface
   - Ask questions, generate code, explain code
3. **ESLint** (`dbaeumer.vscode-eslint`)
   - JavaScript/React linting
4. **Prettier** (`esbenp.prettier-vscode`)
   - Code formatting
5. **Azure Account** (`ms-vscode.azure-account`)
   - Azure integration and authentication
6. **REST Client** (`humao.rest-client`)
   - Test API endpoints from within VS Code
7. **npm Intellisense** (`christian-kohler.npm-intellisense`)
   - Autocomplete npm modules

### Using Command Palette

1. Press `Ctrl+Shift+P` (Windows) or `Cmd+Shift+P` (Mac)
2. Type: `Extensions: Install Extensions`
3. Search for each extension and click Install

## Step 3: Sign In to GitHub Copilot

1. Open Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`)
2. Type: `GitHub Copilot: Sign In`
3. Follow the authentication flow in your browser
4. Authorize VS Code to access your GitHub account

### Verify Copilot is Active

- Look for the Copilot icon in the bottom-right status bar
- Icon should show as "active" (not disabled or error state)
- Click the icon to see Copilot status and settings

## Step 4: Configure Copilot Settings

The project includes pre-configured settings in `.vscode/settings.json`. Key configurations:

```json
{
  "github.copilot.enable": {
    "*": true,
    "javascript": true,
    "javascriptreact": true
  },
  "chat.agent.enabled": true,
  "chat.viewSessions.enabled": true
}
```

### Optional: Customize Copilot Behavior

Open Settings (`Ctrl+,` / `Cmd+,`) and search for "Copilot":

- **Enable/Disable for specific languages**: `github.copilot.enable`
- **Suggestion behavior**: `github.copilot.editor.enableAutoCompletions`
- **Agent sessions**: `chat.agent.enabled`

## Step 5: Install Awesome Copilot MCP Server (Optional)

For enhanced prompts and agents tailored to specific frameworks:

### Prerequisites

- Docker Desktop installed and running

### Installation

1. Click one of these links (will open in VS Code):
   - [Install in VS Code](https://aka.ms/awesome-copilot/mcp/vscode)
   - [Install in VS Code Insiders](https://aka.ms/awesome-copilot/mcp/vscode-insiders)

2. Confirm the installation prompt

3. Docker will download and start the MCP server

### Browse and Install Collections

1. Open Copilot Chat (`Ctrl+Alt+I` / `Cmd+Alt+I`)
2. Type: `/plugin` to browse available plugins
3. Install relevant collections:
   - **Copilot SDK** - For TypeScript/Node.js development
   - **Azure** - Azure-specific helpers
   - **React** - React best practices

Or use CLI:

```bash
copilot plugin marketplace add github/awesome-copilot
copilot plugin install <plugin-name>@awesome-copilot
```

## Step 6: Configure Project-Specific Settings

Open the project folder in VS Code:

```bash
cd c:\DEV\temp\webapp-obo
code .
```

The project includes:

### Launch Configurations (`.vscode/launch.json`)

- **Debug Backend**: Debug Express server with auto-restart
- **Debug Frontend (Chrome/Edge)**: Debug React app in browser
- **Debug Full Stack**: Debug both simultaneously

### Tasks (`.vscode/tasks.json`)

- **Start Backend**: Run backend in development mode
- **Start Frontend**: Run React dev server
- **Install All Dependencies**: Install all project dependencies
- **Run Tests**: Execute tests for backend or frontend

### Workspace Settings (`.vscode/settings.json`)

- Format on save enabled
- ESLint auto-fix on save
- Copilot enabled for all relevant file types
- Terminal defaults to PowerShell

## Step 7: Using GitHub Copilot in This Project

### Inline Suggestions

1. Start typing code and Copilot will suggest completions
2. Press `Tab` to accept suggestion
3. Press `Esc` to dismiss suggestion
4. Press `Alt+]` to see next suggestion
5. Press `Alt+[` to see previous suggestion

**Example:**

```javascript
// Type: "function validate"
// Copilot suggests: function validateQuery(query) { ... }
```

### Copilot Chat

Open Chat: `Ctrl+Alt+I` / `Cmd+Alt+I`

**Useful prompts for this project:**

```
"Explain how the OBO flow works in oboService.js"
```

```
"Generate a unit test for the validateQuery function in adxClient.js"
```

```
"Add error handling to the QueryInterface component"
```

```
"Refactor the ResultsDisplay to use a data table library"
```

```
"Review this code for security vulnerabilities"
```

### Copilot Agents

Create an agent session for complex multi-step tasks:

1. Open Chat view
2. Click the "New Session" button (`+`)
3. Choose agent type:
   - **Local Agent**: Interactive tasks, immediate feedback
   - **Plan Agent**: Create structured implementation plans
   - **Ask Agent**: Questions about codebase

**Example agent tasks:**

```
"Create a comprehensive testing strategy for the OBO authentication flow"
```

```
"Refactor the backend to use a repository pattern for ADX queries"
```

```
"Add pagination support to the query results display"
```

### Slash Commands in Chat

- `/explain` - Explain selected code
- `/fix` - Suggest fixes for problems
- `/new` - Create new file or project
- `/newNotebook` - Create Jupyter notebook
- `/tests` - Generate tests
- `/clear` - Clear chat history

### Context in Chat

Copilot automatically uses:

- Currently open file
- Selected code
- Workspace files
- Git history

You can also:

- `@file` - Reference specific file: `@file backend/server.js`
- `@workspace` - Search across entire workspace
- Drag and drop files into chat

## Step 8: Debugging

### Debug Backend

1. Open `backend/server.js`
2. Press `F5` or click Run → Start Debugging
3. Select "Debug Backend"
4. Set breakpoints by clicking left of line numbers
5. Use Debug Console to evaluate expressions

### Debug Frontend

1. Open `frontend/src/App.jsx`
2. Press `F5` or click Run → Start Debugging
3. Select "Debug Frontend (Chrome)" or "Debug Frontend (Edge)"
4. Browser opens with debugger attached
5. Set breakpoints in VS Code, they'll work in running app

### Debug Full Stack

1. Press `F5` and select "Debug Full Stack"
2. Both backend and frontend start with debuggers
3. Switch between debug sessions in Debug sidebar

## Step 9: Running Tasks

### Via Command Palette

1. Press `Ctrl+Shift+P` / `Cmd+Shift+P`
2. Type: `Tasks: Run Task`
3. Select task (e.g., "Start Backend")

### Via Terminal

1. Press `` Ctrl+` `` to open integrated terminal
2. Run commands directly:

```bash
cd backend
npm run dev
```

### Via Tasks Menu

1. Click Terminal → Run Task
2. Select from list of configured tasks

## Step 10: Testing with REST Client

The project includes `backend/test.http` for API testing:

1. Open `backend/test.http`
2. Click "Send Request" above any request
3. Response appears in new panel
4. Replace `<ACCESS_TOKEN>` with real token for authenticated requests

**Tip:** Use Copilot to generate test requests:

```
"Generate REST Client requests to test all backend endpoints"
```

## Tips for Effective Copilot Usage

### Do's

✅ Write descriptive comments before code - Copilot uses them as context

```javascript
// Function to validate KQL query and check for dangerous operations
function validateQuery(query) {
  // Copilot will generate appropriate validation code
}
```

✅ Use clear variable and function names

```javascript
// Good: Copilot understands intent
function executeAzureDataExplorerQuery(kqlQuery) {}

// Bad: Copilot has less context
function exec(q) {}
```

✅ Break complex tasks into smaller steps

```javascript
// 1. Validate user token
// 2. Exchange token via OBO
// 3. Execute query
// 4. Return results
```

✅ Ask Copilot to explain unfamiliar code

```
"Explain what this MSAL configuration does"
```

✅ Use agents for architectural changes

```
"Refactor the backend to use dependency injection"
```

### Don'ts

❌ Don't blindly accept all suggestions - Review and understand code

❌ Don't paste sensitive data in chat (tokens, secrets, passwords)

❌ Don't ignore ESLint warnings from generated code

❌ Don't rely solely on Copilot for security code

## Troubleshooting

### Copilot Not Working

1. Check status bar icon - should show "Copilot Active"
2. Sign out and sign back in: Command Palette → "GitHub Copilot: Sign Out"
3. Reload VS Code: Command Palette → "Developer: Reload Window"
4. Check subscription status on [GitHub Copilot Settings](https://github.com/settings/copilot)

### Suggestions Not Appearing

1. Ensure Copilot is enabled for file type
2. Check `github.copilot.enable` in settings
3. Wait a few seconds after typing
4. Try reloading window

### Chat Not Responding

1. Check internet connection
2. Look for error icon in chat input
3. Clear chat and try again
4. Check GitHub Copilot status indicator

### Slow Performance

1. Close unused files
2. Exclude large folders from search (in `.vscode/settings.json`)
3. Disable Copilot for specific file types if not needed
4. Restart VS Code

## Keyboard Shortcuts Reference

| Action               | Windows/Linux  | macOS         |
| -------------------- | -------------- | ------------- |
| Open Command Palette | `Ctrl+Shift+P` | `Cmd+Shift+P` |
| Open Copilot Chat    | `Ctrl+Alt+I`   | `Cmd+Alt+I`   |
| Accept Suggestion    | `Tab`          | `Tab`         |
| Dismiss Suggestion   | `Esc`          | `Esc`         |
| Next Suggestion      | `Alt+]`        | `Alt+]`       |
| Previous Suggestion  | `Alt+[`        | `Alt+[`       |
| Open Settings        | `Ctrl+,`       | `Cmd+,`       |
| Toggle Terminal      | `` Ctrl+` ``   | `` Cmd+` ``   |
| Start Debugging      | `F5`           | `F5`          |
| Go to File           | `Ctrl+P`       | `Cmd+P`       |
| Search in Files      | `Ctrl+Shift+F` | `Cmd+Shift+F` |

## Additional Resources

- [GitHub Copilot Documentation](https://docs.github.com/en/copilot)
- [VS Code Copilot Docs](https://code.visualstudio.com/docs/copilot/overview)
- [Awesome Copilot Repository](https://github.com/github/awesome-copilot)
- [MSAL.js Documentation](https://github.com/AzureAD/microsoft-authentication-library-for-js)
- [Azure Data Explorer Documentation](https://docs.microsoft.com/en-us/azure/data-explorer/)

## Getting Help

- GitHub Copilot: In chat, type your question
- VS Code: Help → Show All Commands
- Project Issues: Check README.md and SETUP.md
- Community: Stack Overflow, GitHub Discussions
