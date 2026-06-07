import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getMyLeaves, getTeamLeaves, getAllLeaves,
  getMyBalance, applyLeave, approveLeave, rejectLeave, cancelLeave, attachCertificate,
} from '../services/leaves';
import { ApplyLeaveInput } from '../types';

export function useMyLeaves() {
  return useQuery({ queryKey: ['leaves', 'mine'], queryFn: getMyLeaves });
}

export function useTeamLeaves() {
  return useQuery({ queryKey: ['leaves', 'team'], queryFn: getTeamLeaves });
}

export function useAllLeaves() {
  return useQuery({ queryKey: ['leaves', 'all'], queryFn: getAllLeaves });
}

export function useMyBalance() {
  return useQuery({ queryKey: ['leaves', 'balance'], queryFn: getMyBalance });
}

export function useApplyLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ApplyLeaveInput) => applyLeave(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leaves', 'mine'] });
      qc.invalidateQueries({ queryKey: ['leaves', 'balance'] });
    },
  });
}

export function useApproveLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => approveLeave(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves'] }),
  });
}

export function useRejectLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, comment }: { id: string; comment: string }) => rejectLeave(id, comment),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves'] }),
  });
}

export function useCancelLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cancelLeave(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leaves', 'mine'] });
      qc.invalidateQueries({ queryKey: ['leaves', 'balance'] });
    },
  });
}

export function useAttachCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, url }: { id: string; url: string }) => attachCertificate(id, url),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leaves', 'mine'] }),
  });
}
