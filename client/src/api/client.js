// ---------------------------------------------------------------------------
// Axios instance used by every page.
//  - Adds the JWT to each request automatically.
//  - If the server says the token is invalid (401), logs the user out.
// CHANGE: the API base URL comes from VITE_API_URL (see client/.env.example).
// ---------------------------------------------------------------------------
import axios from 'axios';

export const TOKEN_KEY = 'pcb_token';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const onAuthPage = ['/login', '/signup'].includes(window.location.pathname);
    if (err.response?.status === 401 && !onAuthPage) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Turns any axios error into a human readable message.
export const errorText = (err) =>
  err.response?.data?.message || err.response?.data?.error || err.message || 'Something went wrong';

// Runs Zod-validated PCB inspection on the backend (/api/inspections).
export const runPcbInspection = async ({ boardId, inspectionNotes }) => {
  const { data } = await api.post('/inspections', { boardId, inspectionNotes });
  return data.inspection;
};

export default api;