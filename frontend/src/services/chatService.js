import { acquireAccessToken } from './authService';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

/**
 * Send a chat message to the backend and stream the response via SSE.
 *
 * @param {Array} messages - Conversation history [{ role, content }]
 * @param {Function} onChunk - Called with { type, text?, message?, toolName? } for each SSE event
 * @param {Function} onDone - Called when stream completes
 * @param {Function} onError - Called on error with error message string
 * @param {object} msalInstance - MSAL PublicClientApplication instance
 * @param {object} account - MSAL account object
 */
export async function sendMessage(messages, onChunk, onDone, onError, msalInstance, account) {
  let accessToken;
  try {
    accessToken = await acquireAccessToken(msalInstance, account);
  } catch (err) {
    onError(`Authentication failed: ${err.message}`);
    return;
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ messages }),
    });
  } catch (err) {
    onError(`Network error: ${err.message}`);
    return;
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    onError(errData.error || `Server error: ${response.status}`);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // Keep incomplete line in buffer

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const raw = line.slice(6).trim();
        if (raw === '[DONE]') {
          onDone();
          return;
        }
        try {
          const event = JSON.parse(raw);
          onChunk(event);
        } catch {
          // Ignore malformed SSE lines
        }
      }
    }
    onDone();
  } catch (err) {
    onError(`Stream error: ${err.message}`);
  }
}
