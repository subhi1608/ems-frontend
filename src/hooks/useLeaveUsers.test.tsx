import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';
import React from 'react';
import { useLeaveUsers, usePatchUserRole, usePatchUserManager } from './useLeaveUsers';
import * as leaveUsersService from '../services/leaveUsers';
import { leaveUserKeys } from '../services/leaveUsers';
import type { LeaveUser } from '../types';

vi.mock('../services/leaveUsers', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../services/leaveUsers')>();
  return {
    ...mod,
    fetchLeaveUsers: vi.fn(),
    patchUserRole: vi.fn(),
    patchUserManager: vi.fn(),
  };
});

function createWrapper() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: qc }, children);
  return { qc, wrapper };
}

const mockUsers: LeaveUser[] = [
  { id: 'u1', name: 'Alice', email: 'alice@test.com', role: 'EMPLOYEE', managerId: null },
  { id: 'u2', name: 'Bob', email: 'bob@test.com', role: 'MANAGER', managerId: null },
];

beforeEach(() => { vi.clearAllMocks(); });

describe('useLeaveUsers', () => {
  it('returns leave users from the service', async () => {
    vi.mocked(leaveUsersService.fetchLeaveUsers).mockResolvedValue(mockUsers);
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useLeaveUsers(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(mockUsers);
  });

  it('is pending before fetch resolves', () => {
    vi.mocked(leaveUsersService.fetchLeaveUsers).mockReturnValue(new Promise(() => {}));
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useLeaveUsers(), { wrapper });
    expect(result.current.isPending).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('returns error state when fetchLeaveUsers rejects', async () => {
    vi.mocked(leaveUsersService.fetchLeaveUsers).mockRejectedValue(new Error('Network error'));
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useLeaveUsers(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('usePatchUserRole', () => {
  it('calls patchUserRole with correct args', async () => {
    vi.mocked(leaveUsersService.patchUserRole).mockResolvedValue({ ...mockUsers[0], role: 'MANAGER' });
    const { qc, wrapper } = createWrapper();
    const spy = vi.spyOn(qc, 'invalidateQueries');
    const { result } = renderHook(() => usePatchUserRole(), { wrapper });

    act(() => { result.current.mutate({ id: 'u1', role: 'MANAGER' }); });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(leaveUsersService.patchUserRole).toHaveBeenCalledWith('u1', 'MANAGER');
    expect(spy).toHaveBeenCalledWith({ queryKey: leaveUserKeys.all });
  });

  it('enters error state when patchUserRole rejects', async () => {
    vi.mocked(leaveUsersService.patchUserRole).mockRejectedValue(new Error('Conflict'));
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => usePatchUserRole(), { wrapper });

    act(() => { result.current.mutate({ id: 'u1', role: 'MANAGER' }); });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe('usePatchUserManager', () => {
  it('calls patchUserManager with correct args', async () => {
    vi.mocked(leaveUsersService.patchUserManager).mockResolvedValue({ ...mockUsers[0], managerId: 'u2' });
    const { qc, wrapper } = createWrapper();
    const spy = vi.spyOn(qc, 'invalidateQueries');
    const { result } = renderHook(() => usePatchUserManager(), { wrapper });

    act(() => { result.current.mutate({ id: 'u1', managerId: 'u2' }); });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(leaveUsersService.patchUserManager).toHaveBeenCalledWith('u1', 'u2');
    expect(spy).toHaveBeenCalledWith({ queryKey: leaveUserKeys.all });
  });

  it('enters error state when patchUserManager rejects', async () => {
    vi.mocked(leaveUsersService.patchUserManager).mockRejectedValue(new Error('Not found'));
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => usePatchUserManager(), { wrapper });

    act(() => { result.current.mutate({ id: 'u1', managerId: 'u2' }); });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
