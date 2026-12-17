import { axiosClient, USE_MOCK_API } from '../api/axiosClient';

export const authService = {
  async login({ email, password, role = 'admin' }) {
    if (!USE_MOCK_API) {
      const result = await axiosClient.post('/auth/login', { email, password });
      const user = {
        ...result.user,
        name: result.user.fullName,
        role: result.user.role.toLowerCase(),
      };
      localStorage.setItem('fleetflow_token', result.accessToken);
      localStorage.setItem('fleetflow_refresh_token', result.refreshToken);
      localStorage.setItem('fleetflow_user', JSON.stringify(user));
      return { user, token: result.accessToken };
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
    localStorage.setItem('fleetflow_refresh_token', '');
    return { user, token };
  },

  async logout() {
    try {
      if (!USE_MOCK_API) {
        await axiosClient.post('/auth/logout', {
          refreshToken: localStorage.getItem('fleetflow_refresh_token'),
        });
      }
    } finally {
      localStorage.removeItem('fleetflow_token');
      localStorage.removeItem('fleetflow_refresh_token');
      localStorage.removeItem('fleetflow_user');
    }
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
