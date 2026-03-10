const passport = require('passport');
const { BearerStrategy } = require('passport-azure-ad');

// Log configuration for debugging
console.log('Auth Configuration:', {
  tenantId: process.env.TENANT_ID,
  clientId: process.env.BACKEND_CLIENT_ID,
  metadataUrl: `https://login.microsoftonline.com/${process.env.TENANT_ID}/.well-known/openid-configuration`
});

// Azure AD authentication configuration
// Ensure audience includes api:// prefix if clientID doesn't already have it
const clientId = process.env.BACKEND_CLIENT_ID;
const audience = clientId.startsWith('api://') ? clientId : `api://${clientId}`;

const bearerStrategy = new BearerStrategy({
  identityMetadata: `https://login.microsoftonline.com/${process.env.TENANT_ID}/.well-known/openid-configuration`,
  clientID: clientId,
  audience: audience,
  validateIssuer: false, // Disable issuer validation to support both v1.0 and v2.0
  passReqToCallback: false,
  loggingLevel: 'info',
  scope: ['access_as_user']
}, (token, done) => {
  // Token validation successful
  console.log('Token validated successfully:', {
    aud: token.aud,
    oid: token.oid,
    email: token.email || token.unique_name,
    scp: token.scp
  });
  return done(null, token, token);
});

// Configure passport
passport.use(bearerStrategy);

/**
 * Middleware to validate Azure AD Bearer tokens
 */
const validateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Authentication required. Bearer token not found.'
    });
  }

  // Store the original token
  const token = authHeader.substring(7);

  // Use passport authenticate with proper context
  passport.authenticate('oauth-bearer', { session: false }, (err, user, info) => {
    if (err) {
      console.error('Token verification failed:', err.message);
      console.error('Error details:', err);
      return res.status(401).json({
        error: 'Invalid or expired token',
        details: process.env.NODE_ENV === 'development' ? err.message : undefined
      });
    }

    if (!user) {
      console.error('Authentication failed - no user returned');
      console.error('Info:', info);
      return res.status(401).json({
        error: 'Authentication failed',
        details: process.env.NODE_ENV === 'development' && info ? info.message : undefined
      });
    }

    // Validate audience - support both api:// prefix and plain GUID
    const expectedAudience = process.env.BACKEND_CLIENT_ID;
    const tokenAudience = user.aud;

    // Check if audience matches (either exact match or with api:// prefix)
    const audienceValid = tokenAudience === expectedAudience ||
      tokenAudience === `api://${expectedAudience}` ||
      `api://${tokenAudience}` === expectedAudience;

    if (!audienceValid) {
      console.error('Audience mismatch:', {
        expected: expectedAudience,
        received: tokenAudience
      });
      return res.status(401).json({
        error: 'Invalid token audience',
        details: process.env.NODE_ENV === 'development'
          ? `Expected: ${expectedAudience}, Received: ${tokenAudience}`
          : undefined
      });
    }

    // Attach user info to request
    req.user = user;
    req.token = token;
    next();
  })(req, res, next);
};

module.exports = {
  validateToken
};
