function errorHandler(err, req, res, next) {
  console.error(`[${new Date().toISOString()}] ${err.stack}`);

  
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Username or email already exists.' });
  }

  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' });
}

module.exports = errorHandler;
