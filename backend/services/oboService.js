const { OnBehalfOfCredential } = require('@azure/identity');

/**
 * Exchange user token for ADX token using On-Behalf-Of flow
 * @param {string} userToken - The access token from the user
 * @returns {Promise<string>} - ADX access token
 */
async function getADXToken(userToken) {
  try {
    const credential = new OnBehalfOfCredential({
      tenantId: process.env.TENANT_ID,
      clientId: process.env.BACKEND_CLIENT_ID,
      clientSecret: process.env.BACKEND_CLIENT_SECRET,
      userAssertionToken: userToken
    });

    // Request token for ADX scope
    const adxScope = `${process.env.ADX_CLUSTER_URL}/.default`;
    const tokenResponse = await credential.getToken(adxScope);

    if (!tokenResponse || !tokenResponse.token) {
      throw new Error('Failed to obtain ADX token via OBO flow');
    }

    console.log('Successfully acquired ADX token via OBO flow');
    console.log('Token details:', {
      token: tokenResponse.token,
      expiresOn: tokenResponse.expiresOnTimestamp,
      scopes: tokenResponse.scopes
    });
    return tokenResponse.token;
  } catch (error) {
    console.error('OBO token exchange failed:', error.message);
    throw new Error(`OBO flow error: ${error.message}`);
  }
}

module.exports = {
  getADXToken
};
