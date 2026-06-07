import { leaveClient } from '../api/client';
import { LeaveUser, UserRole } from '../types';

export const fetchLeaveUsers = () =>
  leaveClient.get<LeaveUser[]>('/users').then(r => r.data);

export const patchUserRole = (id: string, role: UserRole) =>
  leaveClient.patch<LeaveUser>(`/users/${id}/role`, { role }).then(r => r.data);

export const patchUserManager = (id: string, managerId: string | null) =>
  leaveClient.patch<LeaveUser>(`/users/${id}/manager`, { managerId }).then(r => r.data);

export const leaveUserKeys = {
  all: ['leaveUsers'] as const,
};
