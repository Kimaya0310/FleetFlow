import { asyncHandler } from '../helpers/asyncHandler.js';
import { authService } from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';

export const authController = {
  login: asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    return sendSuccess(res, result, 'Authentication successful', HTTP_STATUS.OK);
  }),

  refreshToken: asyncHandler(async (req, res) => {
    const result = await authService.refresh(req.body.refreshToken);
    return sendSuccess(res, result, 'Access token refreshed', HTTP_STATUS.OK);
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.body?.refreshToken, req.user?.id);
    return sendSuccess(res, null, 'Logged out successfully', HTTP_STATUS.OK);
  }),
};
