const { executeQuery, validateQuery } = require('../services/adxClient');

/**
 * Controller for executing ADX queries
 */
async function executeQueryHandler(req, res, next) {
  try {
    // Token is already validated by middleware, user info is in req.user
    const { query } = req.body;

    // Validate query
    const validation = validateQuery(query);
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Invalid query',
        details: validation.error
      });
    }

    // Execute query with user's token
    const results = await executeQuery(query, req.token);

    // Return results
    res.json({
      success: true,
      data: results,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Query controller error:', error);

    // Determine appropriate status code
    let statusCode = 500;
    let errorMessage = 'Failed to execute query';

    if (error.message.includes('OBO flow error')) {
      statusCode = 401;
      errorMessage = 'Authentication failed with Azure Data Explorer';
    } else if (error.message.includes('Query execution failed')) {
      statusCode = 400;
      errorMessage = error.message;
    }

    res.status(statusCode).json({
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = {
  executeQuery: executeQueryHandler
};
