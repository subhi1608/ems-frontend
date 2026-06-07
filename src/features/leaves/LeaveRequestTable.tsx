import { useState } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Chip, IconButton, Tooltip, Typography,
} from '@mui/material';
import CancelIcon from '@mui/icons-material/Cancel';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { LeaveRequest, LeaveStatus } from '../../types';
import { useCancelLeave } from '../../hooks/useLeaves';
import { AttachCertificateModal } from './AttachCertificateModal';

const STATUS_COLORS: Record<LeaveStatus, 'warning' | 'success' | 'error' | 'default'> = {
  PENDING:   'warning',
  APPROVED:  'success',
  REJECTED:  'error',
  CANCELLED: 'default',
};

interface Props {
  leaves: LeaveRequest[];
  showEmployee?: boolean;
}

export function LeaveRequestTable({ leaves, showEmployee = false }: Props) {
  const { mutate: cancel } = useCancelLeave();
  const [attachTarget, setAttachTarget] = useState<string | null>(null);

  if (leaves.length === 0) {
    return <Typography color="text.secondary" sx={{ py: 2 }}>No leave requests found.</Typography>;
  }

  return (
    <>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              {showEmployee && <TableCell>Employee</TableCell>}
              <TableCell>Type</TableCell>
              <TableCell>From</TableCell>
              <TableCell>To</TableCell>
              <TableCell>Days</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {leaves.map((row) => (
              <TableRow key={row.id}>
                {showEmployee && <TableCell>{row.employeeName}</TableCell>}
                <TableCell>{row.type}</TableCell>
                <TableCell>{row.startDate}</TableCell>
                <TableCell>{row.endDate}</TableCell>
                <TableCell>{row.totalDays}</TableCell>
                <TableCell>
                  <Chip label={row.status} color={STATUS_COLORS[row.status]} size="small" />
                </TableCell>
                <TableCell sx={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {row.reason}
                </TableCell>
                <TableCell>
                  {row.status === 'PENDING' && !showEmployee && (
                    <Tooltip title="Cancel">
                      <IconButton size="small" onClick={() => cancel(row.id)}>
                        <CancelIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {(row.status === 'PENDING' || row.status === 'APPROVED') &&
                    !row.attachmentUrl && !showEmployee && (
                    <Tooltip title="Attach Certificate">
                      <IconButton size="small" onClick={() => setAttachTarget(row.id)}>
                        <AttachFileIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <AttachCertificateModal
        open={attachTarget !== null}
        leaveId={attachTarget}
        onClose={() => setAttachTarget(null)}
      />
    </>
  );
}
