import { authClient } from '../api/client';
import { User } from '../types';

interface AuthUserResponse {
  id: string;
  email: string;
  name: string;
  role: User['role'];
  must_change_password: boolean;
  employee_id: string | null;
}

function mapUser(u: AuthUserResponse): User {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    must_change_password: u.must_change_password,
  };
}

export async function loginApi(
  email: string,
  password: string
): Promise<{ accessToken: string; user: User; mustChangePassword: boolean }> {
  const res = await authClient.post<{ data: { accessToken: string; user: AuthUserResponse } }>(
    '/login',
    { email, password }
  );
  const { accessToken, user } = res.data.data;
  return { accessToken, user: mapUser(user), mustChangePassword: user.must_change_password };
}

export async function refreshApi(): Promise<{ accessToken: string; user: User }> {
  const res = await authClient.post<{ data: { accessToken: string; user: AuthUserResponse } }>('/refresh');
  const { accessToken, user } = res.data.data;
  return { accessToken, user: mapUser(user) };
}

export async function changePasswordApi(currentPassword: string, newPassword: string): Promise<void> {
  await authClient.post('/change-password', { currentPassword, newPassword });
}

export async function logoutApi(): Promise<void> {
  await authClient.post('/logout');
}
