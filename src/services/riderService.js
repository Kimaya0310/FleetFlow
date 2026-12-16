import { axiosClient, USE_MOCK_API } from '../api/axiosClient';
import { INITIAL_RIDERS } from '../data/mockData';

export const riderService = {
  async getRiders(params = {}) {
    if (!USE_MOCK_API) {
      return axiosClient.get('/riders', { params });
    }
    return [...INITIAL_RIDERS];
  },

  async getRiderById(id) {
    if (!USE_MOCK_API) {
      return axiosClient.get(`/riders/${id}`);
    }
    return INITIAL_RIDERS.find((r) => r.id === id) || null;
  },

  async updateRiderStatus(id, status) {
    if (!USE_MOCK_API) {
      return axiosClient.patch(`/riders/${id}/status`, { status });
    }
    return { id, status };
  },
};
