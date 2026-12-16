import { asyncHandler } from '../helpers/asyncHandler.js';
import { storeService } from '../services/store.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../constants/index.js';

export const storeController = {
  list: asyncHandler(async (req, res) => {
    const stores = await storeService.listStores(req.query);
    return sendSuccess(res, { statusCode: HTTP_STATUS.OK, data: stores });
  }),

  getById: asyncHandler(async (req, res) => {
    const store = await storeService.getStore(req.params.id);
    return sendSuccess(res, { statusCode: HTTP_STATUS.OK, data: store });
  }),

  create: asyncHandler(async (req, res) => {
    const store = await storeService.createStore(req.body);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Store created',
      data: store,
    });
  }),

  update: asyncHandler(async (req, res) => {
    const store = await storeService.updateStore(req.params.id, req.body);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Store updated',
      data: store,
    });
  }),

  remove: asyncHandler(async (req, res) => {
    await storeService.deleteStore(req.params.id);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Store deleted',
    });
  }),
};
