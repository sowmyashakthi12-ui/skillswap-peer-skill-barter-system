import axios from 'axios';

const api = axios.create({
  baseURL: '/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ss_token') || sessionStorage.getItem('ss_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ss_token');
      sessionStorage.removeItem('ss_token');
      if (!window.location.pathname.startsWith('/sign')) {
        window.location.href = '/signin';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
