import axios from 'axios';
import { acquireAccessToken, getActiveAccount } from './authService';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

/**
 * Execute a KQL query against Azure Data Explorer
 * @param {string} query - KQL query string
 * @param {Object} msalInstance - MSAL instance for token acquisition
 * @returns {Promise<Object>} - Query results
 */
export async function executeQuery(query, msalInstance) {
  try {
    // Get active account
    const account = getActiveAccount(msalInstance);
    if (!account) {
      throw new Error('No active account. Please sign in.');
    }

    // Acquire access token
    const token = await acquireAccessToken(msalInstance, account);

    // Make API request
    const response = await axios.post(
      `${API_BASE_URL}/api/query`,
      { query },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return response.data;
  } catch (error) {
    console.error('Query execution failed:', error);

    if (axios.isAxiosError(error)) {
      // Handle HTTP errors - pass through the full error from backend
      const backendError = error.response?.data?.error || error.message;
      const backendDetails = error.response?.data?.details;
      const fullMessage = backendDetails ? `${backendError}\n${backendDetails}` : backendError;
      throw new Error(fullMessage);
    }

    throw error;
  }
}

/**
 * Check backend health
 * @returns {Promise<Object>} - Health status
 */
export async function checkHealth() {
  try {
    const response = await axios.get(`${API_BASE_URL}/health`);
    return response.data;
  } catch (error) {
    console.error('Health check failed:', error);
    throw new Error('Backend service is unavailable');
  }
}
