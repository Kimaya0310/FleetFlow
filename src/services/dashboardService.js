import { axiosClient, USE_MOCK_API } from '../api/axiosClient';
import { INITIAL_NOTIFICATIONS } from '../data/mockData';

export const dashboardService = {
  async getLiveMap() {
    if (!USE_MOCK_API) return axiosClient.get('/map/live');
    return null;
  },

  async getOverview() {
    if (!USE_MOCK_API) {
      return axiosClient.get('/dashboard/overview');
    }
    return {
      slaCompliance: 99.4,
      avgDispatchSeconds: 42,
      notifications: INITIAL_NOTIFICATIONS,
    };
  },
};
