import { leaveClient } from '../api/client';
import { LeaveRequest, LeaveBalance, ApplyLeaveInput } from '../types';

export const applyLeave = (input: ApplyLeaveInput) =>
  leaveClient.post<LeaveRequest>('/leaves', input).then(r => r.data);

export const getMyLeaves = () =>
  leaveClient.get<LeaveRequest[]>('/leaves').then(r => r.data);

export const getTeamLeaves = () =>
  leaveClient.get<LeaveRequest[]>('/leaves/team').then(r => r.data);

export const getAllLeaves = () =>
  leaveClient.get<LeaveRequest[]>('/leaves/admin').then(r => r.data);

export const approveLeave = (id: string) =>
  leaveClient.patch<LeaveRequest>(`/leaves/${id}/approve`).then(r => r.data);

export const rejectLeave = (id: string, managerComment: string) =>
  leaveClient.patch<LeaveRequest>(`/leaves/${id}/reject`, { managerComment }).then(r => r.data);

export const cancelLeave = (id: string) =>
  leaveClient.delete<LeaveRequest>(`/leaves/${id}`).then(r => r.data);

export const getMyBalance = () =>
  leaveClient.get<LeaveBalance>('/leaves/balance').then(r => r.data);

export const attachCertificate = (id: string, attachmentUrl: string) =>
  leaveClient.patch<LeaveRequest>(`/leaves/${id}/certificate`, { attachmentUrl }).then(r => r.data);
