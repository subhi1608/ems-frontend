import { useState } from 'react';
import {
  Box, Button, Typography, CircularProgress, Divider, Alert,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { PageLayout } from '../components/PageLayout';
import { useAuthStore } from '../store/authStore';
import { LeaveBalanceCard } from '../features/leaves/LeaveBalanceCard';
import { LeaveRequestForm } from '../features/leaves/LeaveRequestForm';
import { LeaveRequestTable } from '../features/leaves/LeaveRequestTable';
import { LeaveApprovalPanel } from '../features/leaves/LeaveApprovalPanel';
import { useMyLeaves, useMyBalance, useTeamLeaves, useAllLeaves } from '../hooks/useLeaves';

export default function Leaves() {
  const { user } = useAuthStore();
  const role = user?.role;
  const [applyOpen, setApplyOpen] = useState(false);

  const { data: balance, isLoading: balanceLoading } = useMyBalance();
  const { data: myLeaves = [], isLoading: myLeavesLoading, error: myLeavesError } = useMyLeaves();
  const { data: teamLeaves = [] } = useTeamLeaves();
  const { data: allLeaves = [] } = useAllLeaves();

  return (
    <PageLayout>
      <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h5" fontWeight={700}>Leave Management</Typography>
          {role !== 'ADMIN' && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setApplyOpen(true)}>
              Apply for Leave
            </Button>
          )}
        </Box>

        {balanceLoading ? (
          <CircularProgress size={24} />
        ) : balance ? (
          <LeaveBalanceCard balance={balance} />
        ) : null}

        <Typography variant="h6" sx={{ mb: 1 }}>My Requests</Typography>
        {myLeavesError && <Alert severity="error" sx={{ mb: 2 }}>{(myLeavesError as Error).message}</Alert>}
        {myLeavesLoading ? <CircularProgress size={20} /> : <LeaveRequestTable leaves={myLeaves} />}

        {(role === 'MANAGER' || role === 'ADMIN') && (
          <>
            <Divider sx={{ my: 3 }} />
            <Typography variant="h6" sx={{ mb: 1 }}>Team Pending Requests</Typography>
            <LeaveApprovalPanel leaves={role === 'ADMIN' ? allLeaves : teamLeaves} />

            <Divider sx={{ my: 3 }} />
            <Typography variant="h6" sx={{ mb: 1 }}>All Team Requests</Typography>
            <LeaveRequestTable leaves={role === 'ADMIN' ? allLeaves : teamLeaves} showEmployee />
          </>
        )}
      </Box>

      <LeaveRequestForm open={applyOpen} onClose={() => setApplyOpen(false)} />
    </PageLayout>
  );
}
