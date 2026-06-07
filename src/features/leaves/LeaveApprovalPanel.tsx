import { useState } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Typography, Stack, Chip,
} from '@mui/material';
import { LeaveRequest } from '../../types';
import { useApproveLeave, useRejectLeave } from '../../hooks/useLeaves';

interface Props { leaves: LeaveRequest[] }

export function LeaveApprovalPanel({ leaves }: Props) {
  const { mutate: approve } = useApproveLeave();
  const { mutate: reject } = useRejectLeave();
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [comment, setComment] = useState('');

  const pending = leaves.filter(l => l.status === 'PENDING');

  if (pending.length === 0) {
    return <Typography color="text.secondary" sx={{ py: 2 }}>No pending requests.</Typography>;
  }

  const handleReject = () => {
    if (!rejectTarget) return;
    reject({ id: rejectTarget, comment }, { onSuccess: () => { setRejectTarget(null); setComment(''); } });
  };

  return (
    <>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Employee</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>From</TableCell>
              <TableCell>To</TableCell>
              <TableCell>Days</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pending.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.employeeName}</TableCell>
                <TableCell><Chip label={row.type} size="small" /></TableCell>
                <TableCell>{row.startDate}</TableCell>
                <TableCell>{row.endDate}</TableCell>
                <TableCell>{row.totalDays}</TableCell>
                <TableCell sx={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {row.reason}
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <Button size="small" variant="contained" color="success" onClick={() => approve(row.id)}>
                      Approve
                    </Button>
                    <Button size="small" variant="outlined" color="error" onClick={() => setRejectTarget(row.id)}>
                      Reject
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={!!rejectTarget} onClose={() => setRejectTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Reject Leave Request</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus fullWidth multiline rows={3}
            label="Comment (optional)" value={comment}
            onChange={(e) => setComment(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectTarget(null)}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleReject}>Reject</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
