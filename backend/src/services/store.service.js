import { storeRepository } from '../repositories/store.repository.js';
import { NotFoundError } from '../utils/AppError.js';

export const storeService = {
  listStores(query) {
    return storeRepository.findAll(query);
  },

  async getStore(id) {
    const store = await storeRepository.findById(id);
    if (!store) throw new NotFoundError('Store');
    return store;
  },

  createStore(data) {
    return storeRepository.create(data);
  },

  async updateStore(id, data) {
    await this.getStore(id);
    return storeRepository.update(id, data);
  },

  async deleteStore(id) {
    await this.getStore(id);
    return storeRepository.softDelete(id);
  },
};
