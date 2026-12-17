import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const axiosClient = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('fleetflow_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => response.data?.data,
  async (error) => {
    const originalRequest = error?.config;
    const refreshToken = localStorage.getItem('fleetflow_refresh_token');
    if (
      error?.response?.status === 401 &&
      refreshToken &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh-token')
    ) {
      originalRequest._retry = true;
      try {
        const refreshResponse = await axios.post(`${BASE_URL}/auth/refresh-token`, { refreshToken });
        const accessToken = refreshResponse.data?.data?.accessToken;
        if (!accessToken) throw new Error('Refresh response did not include an access token');
        localStorage.setItem('fleetflow_token', accessToken);
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return axiosClient(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('fleetflow_token');
        localStorage.removeItem('fleetflow_refresh_token');
        localStorage.removeItem('fleetflow_user');
        return Promise.reject(refreshError);
      }
    }
    const normalized = {
      status: error?.response?.status || 500,
      message:
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        'Unexpected network error',
    };
    return Promise.reject(normalized);
  }
);

export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API !== 'false';
