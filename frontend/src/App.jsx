import React from "react";
import {
  MsalProvider,
  AuthenticatedTemplate,
  UnauthenticatedTemplate,
} from "@azure/msal-react";
import LoginButton from "./components/LoginButton";
import QueryInterface from "./components/QueryInterface";
import "./App.css";

function App({ msalInstance }) {
  return (
    <MsalProvider instance={msalInstance}>
      <div className="App">
        <header className="app-header">
          <h1>Azure Data Explorer Query Tool</h1>
          <LoginButton />
        </header>

        <main className="app-main">
          <UnauthenticatedTemplate>
            <div className="welcome-message">
              <h2>Welcome</h2>
              <p>
                Please sign in with your Entra ID account to query Azure Data
                Explorer.
              </p>
            </div>
          </UnauthenticatedTemplate>

          <AuthenticatedTemplate>
            <QueryInterface />
          </AuthenticatedTemplate>
        </main>

        <footer className="app-footer">
          <p>Powered by Microsoft Entra ID and Azure Data Explorer</p>
        </footer>
      </div>
    </MsalProvider>
  );
}

export default App;
