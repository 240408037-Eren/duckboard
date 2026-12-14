export function handleDbError(err, res) {
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    res.status(400).json({ error: 'Validation failed', details });
    return true;
  }

  if (err.name === 'CastError') {
    res.status(400).json({ error: `Invalid ${err.path || 'id'} format` });
    return true;
  }

  if (err.name === 'VersionError') {
    res.status(409).json({ error: 'Issue was updated concurrently, please try again' });
    return true;
  }

  if (err.code === 11000) {
    const keys = Object.keys(err.keyPattern || {});
    let message = 'Duplicate value already exists';
    if (keys.includes('email')) {
      message = 'An account with this email already exists';
    } else if (keys.includes('joinCode')) {
      message = 'A room with this join code already exists';
    }
    res.status(409).json({ error: message });
    return true;
  }

  return false;
}

export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Not found' });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON in request body' });
  }

  if (err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({ error: 'Something went wrong' });
}
