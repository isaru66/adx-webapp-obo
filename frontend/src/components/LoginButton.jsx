import React from "react";
import { useMsal } from "@azure/msal-react";
import { loginRequest } from "../config/authConfig";
import "./LoginButton.css";

function LoginButton() {
  const { instance, accounts } = useMsal();
  const isAuthenticated = accounts.length > 0;

  const handleLogin = async () => {
    try {
      await instance.loginPopup(loginRequest);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await instance.logoutPopup({
        mainWindowRedirectUri: window.location.origin,
      });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="login-button-container">
      {!isAuthenticated ? (
        <button className="btn btn-primary" onClick={handleLogin}>
          Sign in with Entra ID
        </button>
      ) : (
        <div className="user-info">
          <span className="user-name">
            {accounts[0]?.name || accounts[0]?.username}
          </span>
          <button className="btn btn-secondary" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default LoginButton;
