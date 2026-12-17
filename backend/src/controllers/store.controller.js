import { asyncHandler } from '../helpers/asyncHandler.js';
import { storeService } from '../services/store.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';

export const storeController = {
  list: asyncHandler(async (req, res) => {
    const stores = await storeService.listStores(req.query);
    return sendSuccess(res, stores, 'Stores retrieved', HTTP_STATUS.OK);
  }),

  getById: asyncHandler(async (req, res) => {
    const store = await storeService.getStore(req.params.id);
    return sendSuccess(res, store, 'Store retrieved', HTTP_STATUS.OK);
  }),

  create: asyncHandler(async (req, res) => {
    const store = await storeService.createStore(req.body);
    return sendSuccess(res, store, 'Store created', HTTP_STATUS.CREATED);
  }),

  update: asyncHandler(async (req, res) => {
    const store = await storeService.updateStore(req.params.id, req.body);
    return sendSuccess(res, store, 'Store updated', HTTP_STATUS.OK);
  }),

  remove: asyncHandler(async (req, res) => {
    await storeService.deleteStore(req.params.id);
    return sendSuccess(res, null, 'Store deleted', HTTP_STATUS.OK);
  }),
};
