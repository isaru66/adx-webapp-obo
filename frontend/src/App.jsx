import React from "react";
import {
  MsalProvider,
  AuthenticatedTemplate,
  UnauthenticatedTemplate,
} from "@azure/msal-react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import QueryInterface from "./components/QueryInterface";
import ChatPage from "./components/ChatPage";
import NavBar from "./components/NavBar";
import "./App.css";

function App({ msalInstance }) {
  return (
    <MsalProvider instance={msalInstance}>
      <BrowserRouter>
        <div className="App">
          <NavBar />

          <AuthenticatedTemplate>
            <Routes>
              <Route
                path="/"
                element={
                  <main className="app-main">
                    <QueryInterface />
                  </main>
                }
              />
              <Route path="/chat" element={<ChatPage />} />
            </Routes>
          </AuthenticatedTemplate>

          <UnauthenticatedTemplate>
            <main className="app-main">
              <div className="welcome-message">
                <h2>Welcome</h2>
                <p>
                  Please sign in with your Entra ID account to query Azure Data
                  Explorer.
                </p>
              </div>
            </main>
            <footer className="app-footer">
              <p>Powered by Microsoft Entra ID and Azure Data Explorer</p>
            </footer>
          </UnauthenticatedTemplate>
        </div>
      </BrowserRouter>
    </MsalProvider>
  );
}

export default App;

