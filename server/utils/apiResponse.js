export function sendSuccess(res, { status = 200, message = 'Success', data = null } = {}) {
  return res.status(status).json({
    success: true,
    message,
    data,
  });
}

export function sendError(res, { status = 500, message = 'Something went wrong', errors = null, code = null } = {}) {
  const payload = {
    success: false,
    message,
  };
  if (code) payload.code = code;
  if (errors) payload.errors = errors;
  return res.status(status).json(payload);
}
