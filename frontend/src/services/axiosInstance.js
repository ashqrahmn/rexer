import axios from "axios";

export const BASE_URL = import.meta.env.VITE_BASE_URL;

const MUTATING_METHODS = new Set(["post", "put", "delete", "patch"]);
const PUBLIC_PATHS = new Set(["/", "/login", "/signup", "/reset-password"]);

let inMemoryCsrfToken = null;

export const setCsrfToken = (token) => {
  inMemoryCsrfToken = token || null;
};

export const clearCsrfToken = () => {
  inMemoryCsrfToken = null;
};

const getCsrfTokenFromCookie = () => {
  const match = document.cookie.match(/(?:^|;\s*)csrfToken=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
};

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const method = config.method?.toLowerCase();
    if (method && MUTATING_METHODS.has(method)) {
      const token = inMemoryCsrfToken || getCsrfTokenFromCookie();
      if (token) {
        config.headers["X-CSRF-Token"] = token;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearCsrfToken();
      const path = window.location.pathname;
      if (!PUBLIC_PATHS.has(path)) {
        window.location.replace("/login");
      }
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;