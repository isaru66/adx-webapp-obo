import { PublicClientApplication } from '@azure/msal-browser';
import { msalConfig, tokenRequest } from '../config/authConfig';

// Create MSAL instance
const msalInstance = new PublicClientApplication(msalConfig);

/**
 * Initialize MSAL instance
 */
export async function initializeMsal() {
  await msalInstance.initialize();
  return msalInstance;
}

/**
 * Acquire access token silently or via popup
 * @param {Object} instance - MSAL instance
 * @param {Object} account - User account
 * @returns {Promise<string>} - Access token
 */
export async function acquireAccessToken(instance, account) {
  if (!account) {
    throw new Error('No active account. Please sign in.');
  }

  const request = {
    ...tokenRequest,
    account: account
  };

  try {
    // Try silent token acquisition first
    const response = await instance.acquireTokenSilent(request);
    return response.accessToken;
  } catch (error) {
    console.warn('Silent token acquisition failed, falling back to popup:', error);

    // If silent acquisition fails, use popup
    if (error.name === 'InteractionRequiredAuthError') {
      try {
        const response = await instance.acquireTokenPopup(request);
        return response.accessToken;
      } catch (popupError) {
        console.error('Token acquisition via popup failed:', popupError);
        throw popupError;
      }
    }

    throw error;
  }
}

/**
 * Get the current active account
 * @param {Object} instance - MSAL instance
 * @returns {Object|null} - Active account or null
 */
export function getActiveAccount(instance) {
  const accounts = instance.getAllAccounts();

  if (accounts.length === 0) {
    return null;
  }

  // Return the first account if available
  return accounts[0];
}

export default msalInstance;
