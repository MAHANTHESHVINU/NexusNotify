import axios from "axios";

const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? "http://localhost:8000" : "https://nexusnotify.onrender.com");

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 10000,
});