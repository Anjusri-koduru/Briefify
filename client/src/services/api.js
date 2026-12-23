
import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD
    ? 'https://briefify-api.onrender.com/api'
    : '/api');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('briefify_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;

    const message =
      error.code === 'ECONNABORTED'
        ? 'The request timed out. Please try again.'
        : error.response?.data?.message ||
          (!error.response
            ? 'Unable to connect to the Briefify AI backend. Please try again.'
            : 'An unexpected error occurred.');

    if (
      status === 401 &&
      ['TOKEN_EXPIRED', 'INVALID_TOKEN', 'USER_NOT_FOUND'].includes(code)
    ) {
      localStorage.removeItem('briefify_token');
      window.dispatchEvent(new CustomEvent('briefify:unauthorized'));
    }

    const enhanced = new Error(message);
    enhanced.status = status;
    enhanced.code = code;
    enhanced.errors = error.response?.data?.errors || null;

    return Promise.reject(enhanced);
  }
);
