import { asyncHandler } from '../helpers/asyncHandler.js';
import { orderService } from '../services/order.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';

export const orderController = {
  create: asyncHandler(async (req, res) => {
    const order = await orderService.createOrder(req.body, req.user.id);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Order created successfully',
      data: order,
    });
  }),

  list: asyncHandler(async (req, res) => {
    const { items, meta } = await orderService.getOrders(req.query);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Orders retrieved',
      data: items,
      meta,
    });
  }),

  getById: asyncHandler(async (req, res) => {
    const order = await orderService.getOrderById(req.params.id);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Order details retrieved',
      data: order,
    });
  }),

  accept: asyncHandler(async (req, res) => {
    const order = await orderService.acceptOrder(req.params.id, req.user.id);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Order accepted',
      data: order,
    });
  }),

  cancel: asyncHandler(async (req, res) => {
    const order = await orderService.cancelOrder(req.params.id, req.body?.reason, req.user.id);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Order cancelled',
      data: order,
    });
  }),

  updateStatus: asyncHandler(async (req, res) => {
    const order = await orderService.updateOrderStatus(
      req.params.id,
      req.body.status,
      req.body.note,
      req.user.id
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Order status updated',
      data: order,
    });
  }),
};
