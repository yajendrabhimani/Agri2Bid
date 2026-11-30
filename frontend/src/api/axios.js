import axios from "axios"
import { queueProcess, apiQueue } from "@/utils/queue.process"

const BASE_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:7000`

const api = axios.create({
  baseURL: BASE_URL,
})

// Separate instance so refresh requests don't enter api's interceptors.
const refreshApi = axios.create({
  baseURL: BASE_URL,
})

let isRefreshing = false

api.interceptors.request.use(
  (config) => {
    const accessToken = localStorage.getItem("accessToken")

    if (accessToken) {
      config.headers.Authorization = accessToken
    }

    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.url?.includes("/agent/refresh")
    ) {
      return Promise.reject(error)
    }

    // Another request is already refreshing the token.
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        apiQueue.push({ resolve, reject })
      }).then((newToken) => {
        originalRequest.headers.Authorization = newToken
        return api(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    try {
      const refreshToken = localStorage.getItem("refreshToken")

      if (!refreshToken) {
        throw new Error("Refresh token not found")
      }

      const response = await refreshApi.post("/agent/refresh",{ refreshToken })

      const newAccessToken = response.data.newAccessToken

      if (!newAccessToken) {
        throw new Error("New access token not received")
      }

      localStorage.setItem("accessToken", newAccessToken)

      // Resolve requests waiting in the queue.
      queueProcess(null, newAccessToken)

      originalRequest.headers.Authorization = newAccessToken

      return await api(originalRequest)

    } catch (refreshError) {
      queueProcess(refreshError, null)

      localStorage.removeItem("accessToken")
      localStorage.removeItem("refreshToken")

      if (window.location.pathname !== "/login") {
        window.location.assign("/login")
      }

      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

export default api