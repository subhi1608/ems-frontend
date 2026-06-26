import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, MenuItem, TextField, Stack, Alert, CircularProgress, Typography,
} from '@mui/material';
import { useLeaveUsers, usePatchUserRole, usePatchUserManager } from '../../hooks/useLeaveUsers';
import { Employee } from '../../types';
import type { UserRole } from '../../types';

const ROLES: UserRole[] = ['EMPLOYEE', 'MANAGER', 'ADMIN'];

interface Props {
  open: boolean;
  employee: Employee | null;
  onClose: () => void;
}

export function ManageUserModal({ open, employee, onClose }: Props) {
  const { data: users = [], isLoading, error } = useLeaveUsers(open);
  const { mutate: patchRole, isPending: rolePending, error: roleError } = usePatchUserRole();
  const { mutate: patchManager, isPending: managerPending, error: managerError } = usePatchUserManager();

  const leaveUser = users.find(u => u.email === employee?.email);
  const managers = users.filter(u => u.role === 'MANAGER' || u.role === 'ADMIN');

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Manage User — {employee?.full_name}</DialogTitle>
      <DialogContent>
        {isLoading && <CircularProgress size={24} />}
        {error && <Alert severity="error" sx={{ mb: 2 }}>Failed to load user data.</Alert>}
        {!isLoading && !leaveUser && !error && (
          <Alert severity="warning">No leave account found for this employee.</Alert>
        )}
        {leaveUser && (
          <Stack spacing={3} sx={{ mt: 1 }}>
            {(roleError || managerError) && (
              <Alert severity="error">
                {(roleError as Error | null)?.message ?? (managerError as Error | null)?.message ?? 'An error occurred'}
              </Alert>
            )}
            <TextField
              select
              fullWidth
              label="Role"
              value={leaveUser.role}
              disabled={rolePending}
              onChange={e =>
                patchRole({ id: leaveUser.id, role: e.target.value as UserRole })
              }
            >
              {ROLES.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </TextField>
            <TextField
              select
              fullWidth
              label="Manager"
              value={leaveUser.managerId ?? ''}
              disabled={managerPending}
              onChange={e =>
                patchManager({ id: leaveUser.id, managerId: e.target.value || null })
              }
            >
              <MenuItem value="">— None —</MenuItem>
              {managers
                .filter(m => m.id !== leaveUser.id)
                .map(m => <MenuItem key={m.id} value={m.id}>{m.name}</MenuItem>)
              }
            </TextField>
            <Typography variant="caption" color="text.secondary">
              Changes save automatically on selection.
            </Typography>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
