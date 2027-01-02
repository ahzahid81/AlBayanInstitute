import axios from "axios";
import { shrinkFormImages } from "../lib/shrinkImage";

const studentApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

studentApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("studentToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

studentApi.interceptors.request.use(shrinkFormImages);

studentApi.interceptors.response.use(
  (response) => response,
  (error) => {
    // A wrong password on a sign-in form is also a 401; only end the session for other calls.
    if (error.response?.status === 401 && !String(error.config?.url || "").startsWith("/auth/")) {
      localStorage.removeItem("studentToken");
      localStorage.removeItem("student");
      if (window.location.pathname !== "/student-login") {
        window.location.href = "/student-login";
      }
    }
    return Promise.reject(error);
  }
);

export default studentApi;
