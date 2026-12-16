import { asyncHandler } from '../helpers/asyncHandler.js';
import { authService } from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';

export const authController = {
  login: asyncHandler(async (req, res) => {
    const result = await authService.login(req.body);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Authentication successful',
      data: result,
    });
  }),

  refreshToken: asyncHandler(async (req, res) => {
    const result = await authService.refresh(req.body.refreshToken);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Access token refreshed',
      data: result,
    });
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout(req.body?.refreshToken, req.user?.id);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Logged out successfully',
    });
  }),
};
