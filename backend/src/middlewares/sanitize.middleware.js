const stripUnsafe = (value) => {
  if (typeof value === 'string') {
    return value.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  }
  if (Array.isArray(value)) {
    return value.map(stripUnsafe);
  }
  if (value && typeof value === 'object') {
    const sanitized = {};
    for (const [key, val] of Object.entries(value)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      sanitized[key] = stripUnsafe(val);
    }
    return sanitized;
  }
  return value;
};

export const sanitizeInputMiddleware = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = stripUnsafe(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripUnsafe(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = stripUnsafe(req.params);
  }
  next();
};
