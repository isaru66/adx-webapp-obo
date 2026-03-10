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
      // Handle HTTP errors
      const statusCode = error.response?.status;
      const errorMessage = error.response?.data?.error || error.message;

      if (statusCode === 401) {
        throw new Error('Authentication failed. Please sign in again.');
      } else if (statusCode === 400) {
        throw new Error(`Invalid query: ${errorMessage}`);
      } else if (statusCode === 429) {
        throw new Error('Too many requests. Please try again later.');
      } else {
        throw new Error(`Query failed: ${errorMessage}`);
      }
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
