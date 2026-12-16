import { axiosClient, USE_MOCK_API } from '../api/axiosClient';

export const authService = {
  async login({ email, password, role = 'admin' }) {
    if (!USE_MOCK_API) {
      return axiosClient.post('/auth/login', { email, password, role });
    }
    const cleanEmail =
      email?.trim() ||
      (role === 'admin' ? 'ops@fleetflow.io' : 'arjun.rider@fleetflow.io');
    const user = {
      id: role === 'admin' ? 'USR-ADMIN-01' : 'RDR-01',
      name: role === 'admin' ? 'Vikram Sethi' : 'Arjun Mehta',
      title: role === 'admin' ? 'Operations Lead' : 'Senior Fleet Partner',
      email: cleanEmail,
      role,
    };
    const token = `ff_mock_${role}_${Date.now()}`;
    localStorage.setItem('fleetflow_token', token);
    localStorage.setItem('fleetflow_user', JSON.stringify(user));
    return { user, token };
  },

  async logout() {
    if (!USE_MOCK_API) {
      await axiosClient.post('/auth/logout');
    }
    localStorage.removeItem('fleetflow_token');
    localStorage.removeItem('fleetflow_user');
  },

  getCurrentUser() {
    try {
      const raw = localStorage.getItem('fleetflow_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
};
