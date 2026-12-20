import axios from 'axios';
import toast from 'react-hot-toast';

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthCheck =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/me');

    if (status === 401 && !isAuthCheck) {
      window.dispatchEvent(new CustomEvent('fitzone:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') =>
  error?.response?.data?.message || error?.message || fallback;

/**
 * Displays a deduplicated error toast so concurrent or StrictMode failed
 * requests with the same message never stack multiple identical toasts.
 */
export const showErrorToast = (error, fallback) => {
  const msg = typeof error === 'string' ? error : getErrorMessage(error, fallback);
  toast.error(msg, { id: `err:${msg}` });
};

export default api;
