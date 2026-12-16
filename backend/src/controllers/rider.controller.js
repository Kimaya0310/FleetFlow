import { asyncHandler } from '../helpers/asyncHandler.js';
import { riderService } from '../services/rider.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS, ROLES } from '../constants/index.js';
import { AuthorizationError } from '../utils/AppError.js';

export const riderController = {
  list: asyncHandler(async (req, res) => {
    const riders = await riderService.listRiders(req.query);
    return sendSuccess(res, { statusCode: HTTP_STATUS.OK, data: riders });
  }),

  getById: asyncHandler(async (req, res) => {
    const rider = await riderService.getRider(req.params.id);
    return sendSuccess(res, { statusCode: HTTP_STATUS.OK, data: rider });
  }),

  updateLocation: asyncHandler(async (req, res) => {
    if (req.user.role === ROLES.RIDER && req.user.riderId !== req.params.id) {
      throw new AuthorizationError('Riders can only update their own location');
    }
    const updated = await riderService.updateLocation(req.params.id, req.body);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Rider location updated',
      data: updated,
    });
  }),

  getOrders: asyncHandler(async (req, res) => {
    if (req.user.role === ROLES.RIDER && req.user.riderId !== req.params.id) {
      throw new AuthorizationError('Riders can only view their own assigned orders');
    }
    const { items, meta } = await riderService.getRiderOrders(req.params.id, req.query);
    return sendSuccess(res, { statusCode: HTTP_STATUS.OK, data: items, meta });
  }),
};
