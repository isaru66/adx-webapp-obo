export const msalConfig = {
  auth: {
    clientId: process.env.REACT_APP_CLIENT_ID,
    authority: `https://login.microsoftonline.com/${process.env.REACT_APP_TENANT_ID}`,
    redirectUri: window.location.origin,
  },
  cache: {
    cacheLocation: 'sessionStorage',
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) return;
        switch (level) {
          case 0: // Error
            console.error(message);
            break;
          case 1: // Warning
            console.warn(message);
            break;
          case 2: // Info
            console.info(message);
            break;
          case 3: // Verbose
            console.debug(message);
            break;
          default:
            break;
        }
      }
    }
  }
};

export const loginRequest = {
  scopes: [`api://${process.env.REACT_APP_BACKEND_CLIENT_ID}/access_as_user`],
  prompt: 'consent' // Force consent screen to appear
};

export const tokenRequest = {
  scopes: [`api://${process.env.REACT_APP_BACKEND_CLIENT_ID}/access_as_user`],
  forceRefresh: false
};
