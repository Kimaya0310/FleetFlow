import { axiosClient, USE_MOCK_API } from '../api/axiosClient';
import { STORES } from '../data/mockData';

export const storeService = {
  async getStores() {
    if (!USE_MOCK_API) {
      const result = await axiosClient.get('/stores');
      return (Array.isArray(result) ? result : result?.items || []).filter((store) => store.isActive !== false);
    }
    return STORES.map((store) => ({
      id: store.id,
      name: store.name,
      category: store.category,
      latitude: store.lat,
      longitude: store.lng,
      isActive: true,
    }));
  },
};
