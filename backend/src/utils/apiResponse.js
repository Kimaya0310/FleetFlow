import { HTTP_STATUS } from '../constants/index.js';

export const sendSuccess = (res, data = null, message = 'Success', statusCode = HTTP_STATUS.OK, meta = null) => {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
};
