import React from 'react';
import { NavLink } from 'react-router-dom';
import { useMsal } from '@azure/msal-react';
import { loginRequest } from '../config/authConfig';
import './NavBar.css';

function getInitials(account) {
  const name = account?.name;
  if (!name) return (account?.username?.[0] ?? '?').toUpperCase();
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0][0].toUpperCase();
}

function NavBar() {
  const { instance, accounts } = useMsal();
  const account = accounts[0] ?? null;
  const isAuthenticated = !!account;
  const displayName = account?.name || account?.username || '';

  const handleLogin = () => instance.loginPopup(loginRequest);
  const handleLogout = () =>
    instance.logoutPopup({ mainWindowRedirectUri: window.location.origin });

  return (
    <nav className="navbar">
      <div className="navbar__brand">⚡ ADX Explorer</div>

      {isAuthenticated && (
        <div className="navbar__links">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `navbar__link${isActive ? ' navbar__link--active' : ''}`}
          >
            Query
          </NavLink>
          <NavLink
            to="/chat"
            className={({ isActive }) => `navbar__link${isActive ? ' navbar__link--active' : ''}`}
          >
            AI Chat
          </NavLink>
        </div>
      )}

      <div className="navbar__user">
        {isAuthenticated ? (
          <>
            <div className="navbar__avatar" title={displayName}>
              {getInitials(account)}
            </div>
            <span className="navbar__username">{displayName}</span>
            <button className="navbar__logout" onClick={handleLogout}>
              Sign out
            </button>
          </>
        ) : (
          <button className="navbar__login" onClick={handleLogin}>
            Sign in
          </button>
        )}
      </div>
    </nav>
  );
}

export default NavBar;
