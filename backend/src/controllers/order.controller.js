import { asyncHandler } from '../helpers/asyncHandler.js';
import { orderService } from '../services/order.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';

export const orderController = {
  create: asyncHandler(async (req, res) => {
    const order = await orderService.createOrder(req.body, req.user.id);
    return sendSuccess(res, order, 'Order created successfully', HTTP_STATUS.CREATED);
  }),

  list: asyncHandler(async (req, res) => {
    const { items, meta } = await orderService.getOrders(req.query);
    return sendSuccess(res, items, 'Orders retrieved', HTTP_STATUS.OK, meta);
  }),

  getById: asyncHandler(async (req, res) => {
    const order = await orderService.getOrderById(req.params.id, req.user);
    return sendSuccess(res, order, 'Order details retrieved', HTTP_STATUS.OK);
  }),

  history: asyncHandler(async (req, res) => {
    const history = await orderService.getOrderHistory(req.params.id, req.user);
    return sendSuccess(res, history, 'Order history retrieved', HTTP_STATUS.OK);
  }),

  update: asyncHandler(async (req, res) => {
    const order = await orderService.updateOrder(req.params.id, req.body, req.user.id);
    return sendSuccess(res, order, 'Order updated', HTTP_STATUS.OK);
  }),

  delete: asyncHandler(async (req, res) => {
    const order = await orderService.deleteOrder(req.params.id, req.user.id);
    return sendSuccess(res, order, 'Order deleted', HTTP_STATUS.OK);
  }),

  accept: asyncHandler(async (req, res) => {
    const order = await orderService.acceptOrder(req.params.id, req.user.id);
    return sendSuccess(res, order, 'Order accepted', HTTP_STATUS.OK);
  }),

  cancel: asyncHandler(async (req, res) => {
    const order = await orderService.cancelOrder(req.params.id, req.body?.reason, req.user.id);
    return sendSuccess(res, order, 'Order cancelled', HTTP_STATUS.OK);
  }),

  updateStatus: asyncHandler(async (req, res) => {
    const order = await orderService.updateOrderStatus(
      req.params.id,
      req.body.status,
      req.body.note,
      req.user.id,
      req.user
    );
    return sendSuccess(res, order, 'Order status updated', HTTP_STATUS.OK);
  }),
};
