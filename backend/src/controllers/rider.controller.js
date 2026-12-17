import { asyncHandler } from '../helpers/asyncHandler.js';
import { riderService } from '../services/rider.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';

export const riderController = {
  create: asyncHandler(async (req, res) => {
    const rider = await riderService.createRider(req.body, req.user.id);
    return sendSuccess(res, rider, 'Rider created', HTTP_STATUS.CREATED);
  }),

  list: asyncHandler(async (req, res) => {
    const { items, meta } = await riderService.listRiders(req.query);
    return sendSuccess(res, items, 'Riders retrieved', HTTP_STATUS.OK, meta);
  }),

  getById: asyncHandler(async (req, res) => {
    const rider = await riderService.getRider(req.params.id, req.user);
    return sendSuccess(res, rider, 'Rider retrieved', HTTP_STATUS.OK);
  }),

  update: asyncHandler(async (req, res) => {
    const rider = await riderService.updateRider(req.params.id, req.body, req.user);
    return sendSuccess(res, rider, 'Rider updated', HTTP_STATUS.OK);
  }),

  remove: asyncHandler(async (req, res) => {
    const rider = await riderService.deleteRider(req.params.id, req.user.id);
    return sendSuccess(res, rider, 'Rider deleted', HTTP_STATUS.OK);
  }),

  activate: asyncHandler(async (req, res) => {
    const rider = await riderService.activateRider(req.params.id, req.user.id);
    return sendSuccess(res, rider, 'Rider activated', HTTP_STATUS.OK);
  }),

  deactivate: asyncHandler(async (req, res) => {
    const rider = await riderService.deactivateRider(req.params.id, req.user.id);
    return sendSuccess(res, rider, 'Rider deactivated', HTTP_STATUS.OK);
  }),

  updateStatus: asyncHandler(async (req, res) => {
    const rider = await riderService.changeStatus(req.params.id, req.body.status, req.user);
    return sendSuccess(res, rider, 'Rider status updated', HTTP_STATUS.OK);
  }),

  updateLocation: asyncHandler(async (req, res) => {
    const rider = await riderService.updateLocation(req.params.id, req.body, req.user);
    return sendSuccess(res, rider, 'Rider location updated', HTTP_STATUS.OK);
  }),

  getOrders: asyncHandler(async (req, res) => {
    const { items, meta } = await riderService.getRiderOrders(req.params.id, req.query, req.user);
    return sendSuccess(res, items, 'Rider orders retrieved', HTTP_STATUS.OK, meta);
  }),

  dashboard: asyncHandler(async (req, res) => {
    const data = await riderService.getDashboard(req.params.id, req.user);
    return sendSuccess(res, data, 'Rider dashboard retrieved', HTTP_STATUS.OK);
  }),
};
