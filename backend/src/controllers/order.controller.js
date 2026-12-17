import { asyncHandler } from '../helpers/asyncHandler.js';
import { orderService } from '../services/order.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';
import { assignmentService } from '../services/assignment.service.js';

export const orderController = {
  create: asyncHandler(async (req, res) => {
    const order = await orderService.createOrder(req.body, req.user.id, req.get('Idempotency-Key') || null);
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

  restore: asyncHandler(async (req, res) => {
    const order = await orderService.restoreOrder(req.params.id, req.body?.reason, req.user.id);
    return sendSuccess(res, order, 'Order restored', HTTP_STATUS.OK);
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

  assign: asyncHandler(async (req, res) => {
    const order = await assignmentService.assignNearestRider(req.params.id, req.user.id);
    return sendSuccess(res, order, 'Rider assigned to order', HTTP_STATUS.OK);
  }),

  reassign: asyncHandler(async (req, res) => {
    const order = await assignmentService.reassignRider(req.params.id, req.user.id);
    return sendSuccess(res, order, 'Order reassigned', HTTP_STATUS.OK);
  }),

  assignment: asyncHandler(async (req, res) => {
    const history = await assignmentService.getAssignment(req.params.id);
    return sendSuccess(res, history, 'Assignment history retrieved', HTTP_STATUS.OK);
  }),
};
