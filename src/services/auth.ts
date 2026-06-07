import axios from 'axios';
import { leaveClient, LEAVE_BASE } from '../api/client';
import { User } from '../types';

export async function loginApi(email: string, password: string): Promise<{ accessToken: string; user: User }> {
  const res = await leaveClient.post<{ token: string; user: User }>('/auth/login', { email, password });
  return { accessToken: res.data.token, user: res.data.user };
}

export async function refreshApi(): Promise<{ accessToken: string; user: User }> {
  const res = await axios.post<{ token: string; user: User }>(
    `${LEAVE_BASE}/auth/refresh`,
    {},
    { withCredentials: true }
  );
  return { accessToken: res.data.token, user: res.data.user };
}
