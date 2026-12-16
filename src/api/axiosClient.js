import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://api.fleetflow.internal/v2';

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
  (response) => response.data,
  (error) => {
    const normalized = {
      status: error?.response?.status || 500,
      message:
        error?.response?.data?.message ||
        error?.message ||
        'Unexpected network error',
    };
    return Promise.reject(normalized);
  }
);

export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API !== 'false';
