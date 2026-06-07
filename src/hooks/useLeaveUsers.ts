import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchLeaveUsers, patchUserRole, patchUserManager, leaveUserKeys } from '../services/leaveUsers';
import { UserRole } from '../types';

export function useLeaveUsers() {
  return useQuery({ queryKey: leaveUserKeys.all, queryFn: fetchLeaveUsers });
}

export function usePatchUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => patchUserRole(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: leaveUserKeys.all }),
  });
}

export function usePatchUserManager() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, managerId }: { id: string; managerId: string | null }) =>
      patchUserManager(id, managerId),
    onSuccess: () => qc.invalidateQueries({ queryKey: leaveUserKeys.all }),
  });
}
