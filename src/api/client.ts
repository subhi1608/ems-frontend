import axios, { AxiosInstance } from 'axios';
import { useAuthStore } from '../store/authStore';
import { router } from '../router';

export const AUTH_BASE = import.meta.env.VITE_AUTH_API_URL || '/auth/v1';
export const LEAVE_BASE = import.meta.env.VITE_LEAVE_API_URL || '/leave/v1';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
});

export const authClient = axios.create({
  baseURL: AUTH_BASE,
  withCredentials: true,
});

export const leaveClient = axios.create({
  baseURL: LEAVE_BASE,
  withCredentials: true,
});

function attachToken(config: Parameters<Parameters<AxiosInstance['interceptors']['request']['use']>[0]>[0]) {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}

apiClient.interceptors.request.use(attachToken);
leaveClient.interceptors.request.use(attachToken);
authClient.interceptors.request.use(attachToken);

async function handle401(error: unknown, retry: () => Promise<unknown>) {
  const err = error as { config?: { _retry?: boolean }; response?: { status: number } };
  if (err.response?.status === 401 && !err.config?._retry) {
    if (err.config) err.config._retry = true;
    try {
      const res = await axios.post<{ data: { accessToken: string; user: unknown } }>(
        `${AUTH_BASE}/refresh`,
        {},
        { withCredentials: true }
      );
      const { accessToken, user } = res.data.data;
      useAuthStore.getState().setAuth(accessToken, user as never);
      if (err.config) (err.config as Record<string, string>).Authorization = `Bearer ${accessToken}`;
      return retry();
    } catch {
      useAuthStore.getState().clearAuth();
      router.navigate({ to: '/login' });
    }
  }
  return Promise.reject(error);
}

apiClient.interceptors.response.use((res) => res, (error) => handle401(error, () => apiClient(error.config)));
leaveClient.interceptors.response.use((res) => res, (error) => handle401(error, () => leaveClient(error.config)));
authClient.interceptors.response.use((res) => res, (error) => handle401(error, () => authClient(error.config)));
