import axios from "axios";
import { shrinkFormImages } from "../lib/shrinkImage";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.request.use(shrinkFormImages);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // A wrong password on a sign-in form is also a 401; only end the session for other calls.
    if (error.response?.status === 401 && !String(error.config?.url || "").startsWith("/auth/")) {
      localStorage.removeItem("token");
      localStorage.removeItem("teacher");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;